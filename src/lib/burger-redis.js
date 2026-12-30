import process from "node:process";

export function burgerRedisSettings() {
  const env = process.env;
  const pair = [
    [env.BURGER_KV_REST_API_URL, env.BURGER_KV_REST_API_TOKEN],
    [env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN],
    [env.KV_REST_API_URL, env.KV_REST_API_TOKEN],
  ].find(([url, key]) => url && key);
  return pair ? { url: pair[0], key: pair[1] } : null;
}

export async function burgerRedis(connection, command, timeout = 5000) {
  const response = await fetch(connection.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${connection.key}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error("Redis request failed");
  const data = await response.json();
  if (data.error || data.result === undefined) throw new Error("Redis command failed");
  return data.result;
}
