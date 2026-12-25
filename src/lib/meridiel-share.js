import process from "node:process";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { checkOrigin } from "../../api/_request-security.js";

// Meridiel public share links: a read-only snapshot of someone's atlas.
//
// Privacy model: the browser sends only what the public page shows —
// routes (airport code, city, country, coordinates), the month of each
// flight, the airline name and a display name the owner typed. Notes,
// seats, flight numbers, registrations, photos, exact dates and account
// details never leave the device. The schema below is strict, so a
// client that tries to send anything else is rejected.
//
// Ownership without accounts: the creating browser makes a random 32-hex
// owner secret and keeps it in localStorage. Redis stores only its SHA-256;
// update and delete require the secret.

export const SHARE_TTL_DAYS = 400;
const shareTtl = SHARE_TTL_DAYS * 24 * 60 * 60;
const maxBody = 512 * 1024;
export const MAX_SHARED_FLIGHTS = 2000;
const ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const ID_LENGTH = 10;

// Strip control characters (they're the point of this pattern).
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/g;
const text = (max) => z.string().max(max).transform((value) => value.replace(CONTROL, "").trim());
const airport = z.strictObject({
  code: z.string().regex(/^[A-Z]{3}$/),
  city: text(80),
  country: text(80),
  cc: z.string().regex(/^([a-z]{2})?$/),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
const flight = z.strictObject({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  airline: text(80).optional(),
  from: airport,
  to: airport,
});
const owner = z.string().regex(/^[a-f0-9]{32}$/);
const shareId = z.string().regex(new RegExp(`^[${ID_ALPHABET}]{${ID_LENGTH}}$`));
const atlas = {
  name: text(40).pipe(z.string().min(1)),
  flights: z.array(flight).min(1).max(MAX_SHARED_FLIGHTS),
};
const shareRequest = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("create"), owner, ...atlas }),
  z.strictObject({ action: z.literal("update"), id: shareId, owner, ...atlas }),
  z.strictObject({ action: z.literal("delete"), id: shareId, owner }),
]);

export function settings(env = process.env) {
  const pair = [
    [env.MERIDIEL_KV_REST_API_URL, env.MERIDIEL_KV_REST_API_TOKEN],
    [env.BURGER_KV_REST_API_URL, env.BURGER_KV_REST_API_TOKEN],
    [env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN],
    [env.KV_REST_API_URL, env.KV_REST_API_TOKEN],
  ].find(([url, key]) => url && key);
  return pair ? { url: pair[0], key: pair[1] } : null;
}

async function redis(connection, fetchImpl, ...command) {
  const response = await fetchImpl(connection.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${connection.key}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Redis request failed");
  const data = await response.json();
  if (data.error || data.result === undefined) throw new Error("Redis command failed");
  return data.result;
}

const json = (body, status = 200, cache = "no-store") =>
  Response.json(body, { status, headers: { "Cache-Control": cache } });

const hash = (value) => createHash("sha256").update(value).digest("hex");

export function newShareId(bytes = randomBytes(ID_LENGTH)) {
  let id = "";
  for (let i = 0; i < ID_LENGTH; i++) id += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  return id;
}

export function parseShareRequest(body) {
  return shareRequest.safeParse(body);
}

async function readBody(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) return { status: 415 };
  if (Number(request.headers.get("content-length")) > maxBody) return { status: 413 };
  const raw = await request.text();
  if (raw.length > maxBody) return { status: 413 };
  try { return { body: JSON.parse(raw) }; } catch { return { status: 400 }; }
}

async function limited(connection, fetchImpl, request, scope, perMinute) {
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const salt = process.env.RATE_LIMIT_KEY_SALT ?? connection.key;
  const key = `meridiel:limit:${scope}:${Math.floor(Date.now() / 60000)}:${hash(`${salt}:${ip}`).slice(0, 32)}`;
  const count = await redis(connection, fetchImpl, "INCR", key);
  if (count === 1) await redis(connection, fetchImpl, "EXPIRE", key, "120");
  return count > perMinute;
}

/** GET /api/meridiel/share?id=… — the public, read-only snapshot. */
export async function readShare(request, { fetchImpl = fetch, env = process.env } = {}) {
  const connection = settings(env);
  if (!connection) return json({ error: "unavailable" }, 503);
  const id = shareId.safeParse(new URL(request.url).searchParams.get("id") ?? "");
  if (!id.success) return json({ error: "input" }, 422);
  try {
    if (await limited(connection, fetchImpl, request, "read", 240)) return json({ error: "rate" }, 429);
    const data = await redis(connection, fetchImpl, "HGET", `meridiel:share:${id.data}`, "data");
    if (!data) return json({ error: "missing" }, 404);
    // Snapshots change only when their owner republishes, so a short
    // shared cache keeps a popular link cheap without serving stale data long.
    return json({ id: id.data, ...JSON.parse(data) }, 200, "public, max-age=60, s-maxage=60");
  } catch (error) {
    console.error("Meridiel share read failed", error instanceof Error ? error.name : "Unknown error");
    return json({ error: "unavailable" }, 503);
  }
}

/** POST /api/meridiel/share — create, update or delete the caller's link. */
export async function writeShare(request, { fetchImpl = fetch, env = process.env, now = Date.now() } = {}) {
  const origin = Object.fromEntries(request.headers);
  if (origin.origin && !checkOrigin(origin).allowed) return json({ error: "origin" }, 403);
  const connection = settings(env);
  if (!connection) return json({ error: "unavailable" }, 503);

  const { body, status } = await readBody(request);
  if (status) return json({ error: "input" }, status);
  const parsed = parseShareRequest(body);
  if (!parsed.success) return json({ error: "input" }, 422);
  const input = parsed.data;

  try {
    const scope = input.action === "create" ? "create" : "write";
    if (await limited(connection, fetchImpl, request, scope, input.action === "create" ? 5 : 30)) {
      return json({ error: "rate" }, 429);
    }
    const ownerHash = hash(input.owner);
    const snapshot = (createdAt) => JSON.stringify({
      v: 1, name: input.name, flights: input.flights, createdAt, updatedAt: now,
    });

    if (input.action === "create") {
      for (let attempt = 0; attempt < 4; attempt++) {
        const id = newShareId();
        const key = `meridiel:share:${id}`;
        // HSETNX claims the id atomically; a collision just retries.
        if (await redis(connection, fetchImpl, "HSETNX", key, "owner", ownerHash) !== 1) continue;
        await redis(connection, fetchImpl, "HSET", key, "data", snapshot(now));
        await redis(connection, fetchImpl, "EXPIRE", key, String(shareTtl));
        return json({ id, expiresInDays: SHARE_TTL_DAYS }, 201);
      }
      return json({ error: "unavailable" }, 503);
    }

    const key = `meridiel:share:${input.id}`;
    const stored = await redis(connection, fetchImpl, "HGET", key, "owner");
    if (!stored) return json({ error: "missing" }, 404);
    if (stored !== ownerHash) return json({ error: "owner" }, 403);

    if (input.action === "delete") {
      await redis(connection, fetchImpl, "DEL", key);
      return json({ deleted: true });
    }
    const previous = JSON.parse((await redis(connection, fetchImpl, "HGET", key, "data")) || "{}");
    await redis(connection, fetchImpl, "HSET", key, "data", snapshot(previous.createdAt || now));
    await redis(connection, fetchImpl, "EXPIRE", key, String(shareTtl));
    return json({ id: input.id, expiresInDays: SHARE_TTL_DAYS });
  } catch (error) {
    console.error("Meridiel share write failed", error instanceof Error ? error.name : "Unknown error");
    return json({ error: "unavailable" }, 503);
  }
}
