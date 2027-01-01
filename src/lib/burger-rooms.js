import process from "node:process";

import { createHash } from "node:crypto";
import { z } from "zod";
import { burgerRedis, burgerRedisSettings } from "./burger-redis.js";
import { readJson, RequestError } from "./burger-http.js";
import { analyzePublicRecipe } from "./burger-integration.js";
import { combineTickets, orderItem } from "./burger-orders.js";
import { fromPublicRecipe, sides, validate } from "../../public/burger.builder/recipe.js";
import { checkOrigin } from "../../api/_request-security.js";

const roomLifetime = 24 * 60 * 60;
const maxMembers = 20;
const token = z.string().regex(/^[a-f0-9]{32}$/);
const credentials = { room: token, member: token };
// Fries and drinks can be ordered without a burger. The other recipe fields are ignored then.
const roomItem = orderItem.extend({ side: z.enum(["fries", "drink"]).optional() });
const maxItemsPerMember = 30;
const roomRequest = z.union([
  z.strictObject({ action: z.literal("create"), ...credentials }),
  z.strictObject({ action: z.literal("read"), ...credentials }),
  z.strictObject({
    action: z.literal("save"),
    ...credentials,
    items: z.array(roomItem).min(1).max(maxItemsPerMember),
  }),
  // Pages opened before a member could send several items still use this form.
  z.strictObject({ action: z.literal("save"), ...credentials, item: orderItem }),
  z.strictObject({ action: z.literal("remove"), ...credentials }),
]);

// A room is one Redis hash. Each member writes a separate field. Checking the
// capacity and updating the field in one operation avoids lost concurrent edits.
const updateRoom = `
local key = KEYS[1]
local action, member, items = ARGV[1], ARGV[2], ARGV[3]
if action == 'create' then
  if redis.call('EXISTS', key) == 0 then
    redis.call('HSET', key, 'expiresAt', ARGV[4])
    redis.call('EXPIRE', key, ARGV[5])
  end
elseif redis.call('EXISTS', key) == 0 then
  return {'missing'}
elseif action == 'save' then
  if redis.call('HEXISTS', key, member) == 0 and redis.call('HLEN', key) > tonumber(ARGV[6]) then
    return {'full'}
  end
  redis.call('HSET', key, member, items)
elseif action == 'remove' then
  redis.call('HDEL', key, member)
end
return redis.call('HGETALL', key)
`;

const limitRequests = `
local requests = redis.call('INCR', KEYS[1])
if requests == 1 then redis.call('EXPIRE', KEYS[1], 60) end
return requests
`;

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function roomAvailability() {
  return json({
    available: Boolean(burgerRedisSettings()),
    lifetimeHours: roomLifetime / 3600,
    maxMembers,
    maxItemsPerMember,
    maxItems: maxMembers, // Deprecated v2 alias for member capacity. Remove in v3.
  });
}

function analyzeItem({ name, side, ...item }) {
  if (!side) return { ...analyzePublicRecipe(item), dinerName: name };
  const recipe = validate(fromPublicRecipe(item.recipe ?? {}));
  const [line] = sides(
    side === "fries" ? { ...recipe, drink: "No drink" } : { ...recipe, fries: "No fries" },
  );
  if (!line) throw new RangeError("Choose fries or a drink.");
  const description = line.replace(/^\d+ × /, "");
  const count = side === "fries" ? recipe.qty : recipe.drinkQty;
  return { name: description, englishTicket: `${count} × ${description}`, dinerName: name };
}

function memberField(member) {
  return createHash("sha256").update(member).digest("hex");
}

export async function handleRoom(request) {
  const origin = Object.fromEntries(request.headers);
  if (origin.origin && !checkOrigin(origin).allowed) return json({ error: "origin" }, 403);
  const connection = burgerRedisSettings();
  if (!connection) return json({ error: "unavailable" }, 503);

  try {
    const parsed = roomRequest.safeParse(await readJson(request));
    if (!parsed.success) return json({ error: "input" }, 422);
    const { room, member, action, item, items = item && [item] } = parsed.data;
    items?.forEach(analyzeItem);

    const memberKey = memberField(member);
    const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0] ?? "unknown";
    const salt = process.env.RATE_LIMIT_KEY_SALT ?? connection.key;
    const subject = createHash("sha256").update(`${salt}:${ip}`).digest("hex");
    const throttle = action === "create" ? "create" : "room";
    const requests = await burgerRedis(connection, ["EVAL", limitRequests, 1, `burger:limit:${throttle}:${subject}`]);
    if (requests > (action === "create" ? 6 : 360)) return json({ error: "rate" }, 429);

    const expiresAt = Date.now() + roomLifetime * 1000;
    const pairs = await burgerRedis(connection, [
      "EVAL", updateRoom, 1, `burger:room:${room}`, action, memberKey,
      JSON.stringify(items ?? null), String(expiresAt), String(roomLifetime), String(maxMembers),
    ]);
    if (pairs[0] === "missing") return json({ error: "expired" }, 404);
    if (pairs[0] === "full") return json({ error: "full" }, 409);

    const entries = [];
    let expiry;
    for (let index = 0; index < pairs.length; index += 2) {
      if (pairs[index] === "expiresAt") expiry = Number(pairs[index + 1]);
      else {
        const own = pairs[index] === memberKey;
        // Rooms created before members could send several items store a single object.
        for (const item of [JSON.parse(pairs[index + 1])].flat())
          entries.push({ ...analyzeItem(item), own });
      }
    }
    return json({
      room,
      expiresAt: expiry,
      items: entries.map(({ dinerName, name, englishTicket, own }) => ({
        ...(dinerName === undefined ? {} : { name: dinerName }),
        recipeName: name,
        ticket: englishTicket,
        own,
      })),
      englishTicket: combineTickets(entries),
    });
  } catch (error) {
    if (error instanceof RequestError) return json({ error: "input" }, error.status);
    if (error instanceof RangeError) return json({ error: "recipe" }, 422);
    console.error("Burger order room unavailable", error instanceof Error ? error.name : "Unknown error");
    return json({ error: "unavailable" }, 503);
  }
}
