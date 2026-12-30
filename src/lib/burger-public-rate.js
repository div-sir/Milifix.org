import { createHmac } from "node:crypto";
import process from "node:process";
import { burgerRedis, burgerRedisSettings } from "./burger-redis.js";

const windowMs = 60_000;
const budgets = { rest: 120, mcp: 240 };
const maxLocalKeys = 4096;
const local = new Map();
let activeWindow = -1;
let redisRetryAt = 0;

const countRequest = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], 65) end
return count
`;

// Zero allows the request. Positive values are the seconds until the next window.
export async function burgerRetryAfter(request, scope, now = Date.now()) {
  const forwarded = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim();
  if (!forwarded && process.env.VERCEL_ENV !== "production") return 0;
  const ip = forwarded || "unknown";
  const connection = burgerRedisSettings();
  const keySalt = process.env.RATE_LIMIT_KEY_SALT || connection?.key || "burger-public";
  const subject = createHmac("sha256", keySalt).update(ip).digest("hex");
  const window = Math.floor(now / windowMs);
  if (activeWindow !== window) {
    local.clear();
    activeWindow = window;
  }
  const key = `burger:public-rate:${scope}:${window}:${subject}`;
  const retryAfter = Math.ceil(((window + 1) * windowMs - now) / 1000);
  const limit = budgets[scope];

  // A bounded per-instance counter also protects service when Redis is slow.
  const localCount = local.get(key) ?? 0;
  if (localCount >= limit) return retryAfter;
  if (!local.has(key) && local.size >= maxLocalKeys) local.delete(local.keys().next().value);
  local.set(key, localCount + 1);
  if (!connection || now < redisRetryAt) return 0;

  try {
    const count = await burgerRedis(connection, ["EVAL", countRequest, 1, key], 1000);
    if (!Number.isInteger(count)) throw new Error("Invalid rate limit counter");
    if (count > limit) {
      if (activeWindow === window && local.has(key)) local.set(key, limit);
      return retryAfter;
    }
  } catch {
    if (Date.now() >= redisRetryAt) console.warn("Burger Builder limiter using local counters");
    redisRetryAt = Date.now() + 10_000;
  }
  return 0;
}
