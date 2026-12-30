import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as v1 } from "../api/burger-builder/v1.js";
import { POST as v2 } from "../api/burger-builder/v2.js";
import { POST as batch } from "../api/burger-builder/orders.js";
import { POST as mcp } from "../api/burger-builder/mcp-v2.js";
import { burgerRetryAfter } from "../src/lib/burger-public-rate.js";

const request = (path = "/api/burger-builder/v2", body = "{}") =>
  new Request(`https://milifix.com${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json, text/event-stream",
      "x-vercel-forwarded-for": "192.0.2.1",
    },
    body,
  });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Burger Builder public quotas", () => {
  it("shares the REST budget between versions and batch, with a separate MCP budget", async () => {
    vi.useFakeTimers({ now: new Date("2026-01-01T00:00:20Z") });
    for (const env of ["BURGER_KV_REST_API_URL", "UPSTASH_REDIS_REST_URL", "KV_REST_API_URL"]) {
      vi.stubEnv(env, "");
    }
    for (let index = 0; index < 120; index++) {
      const post = index % 2 ? v1 : v2;
      expect((await post(request())).status).toBe(200);
    }
    const response = await batch(request("/api/burger-builder/v2/orders", '{"items":[{}]}'));
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("40");
    expect(response.headers.get("access-control-expose-headers")).toBe("Retry-After");

    const init = '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"test","version":"1"}}}';
    expect((await mcp(request("/mcp/burger.builder", init))).status).toBe(200);
    for (let index = 1; index < 240; index++) {
      expect(await burgerRetryAfter(request(), "mcp")).toBe(0);
    }
    const rejected = await mcp(request("/mcp/burger.builder", init));
    expect(rejected.status).toBe(429);
    expect(rejected.headers.get("retry-after")).toBe("40");
    expect(await rejected.json()).toMatchObject({ jsonrpc: "2.0", error: { message: "Too many requests." } });
    vi.setSystemTime(new Date("2026-01-01T00:01:00Z"));
    expect((await v2(request())).status).toBe(200);
  });

  it("honors a shared Redis count and avoids additional Redis calls for a blocked IP", async () => {
    vi.stubEnv("BURGER_KV_REST_API_URL", "https://redis.example.invalid");
    vi.stubEnv("BURGER_KV_REST_API_TOKEN", "fake-test-token");
    const fetcher = vi.fn(async () => Response.json({ result: 121 }));
    vi.stubGlobal("fetch", fetcher);
    const now = Date.parse("2026-01-01T00:02:20Z");
    expect(await burgerRetryAfter(request(), "rest", now)).toBe(40);
    expect(await burgerRetryAfter(request(), "rest", now)).toBe(40);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("keeps ordinary requests usable if Redis times out", async () => {
    vi.useFakeTimers({ now: new Date("2026-01-01T00:03:20Z") });
    vi.stubEnv("BURGER_KV_REST_API_URL", "https://redis.example.invalid");
    vi.stubEnv("BURGER_KV_REST_API_TOKEN", "fake-test-token");
    const fetcher = vi.fn(async () => { throw new DOMException("Timed out", "TimeoutError"); });
    vi.stubGlobal("fetch", fetcher);
    expect((await v2(request())).status).toBe(200);
    expect((await v2(request())).status).toBe(200);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
