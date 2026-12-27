// 神社地圖的 MCP：唯讀，資料取自 /shrine-map/data.json（src/lib/shrine-map-data.ts 產生）。
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const _meta = { securitySchemes: [{ type: "noauth" }] };
const notice = "開放時間、金額與日期可能變動；announced 為 false 的日期是依往年慣例推算。出發前請以官網與現場公告為準。";
/** 沒寫結束日的限定品，開始這麼多天後視為結束；與 limited-items.ts 的 OPEN_ENDED_DAYS 一致 */
export const OPEN_ENDED_DAYS = 60;

const reply = (data) => ({ content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data });
const refuse = (text) => ({ isError: true, content: [{ type: "text", text }] });
const day = z.iso.date();

const japanToday = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
const addDays = (date, days) => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
const lastDay = (e) => e.end ?? addDays(e.start, OPEN_ENDED_DAYS);

function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

const placeText = (p) =>
  [p.name, p.nameJa, p.reading, p.kind, p.city, p.area, p.nearestStation, p.summary, ...p.themes, ...p.omamori.flatMap((o) => [o.name, o.wish])]
    .join(" ")
    .toLowerCase();
/** 空白分開的每個詞都要出現 */
const includesAll = (text, query) => query.toLowerCase().split(/\s+/).every((word) => text.includes(word));

/** 選項取自資料，新增地區時不必改這裡；填錯時把可用的列出來。 */
function choice(label, value, options) {
  if (!value) return null;
  const found = options.filter((o) => o.includes(value));
  return found.length ? null : `沒有「${value}」這個${label}。可用的有：${options.join("、")}`;
}
const unique = (list) => [...new Set(list)];

export function createShrineServer(load) {
  const server = new McpServer(
    { name: "milifix-shrine-map", title: "日本神社地圖", version: "1.0.0" },
    {
      instructions:
        "Shrines and temples in Japan for Traditional Chinese speaking travellers, with festivals and limited-time omamori and goshuin. Data is in Traditional Chinese. Link people to the returned url, and tell them to confirm dates and prices with the official site.",
    },
  );
  const tool = (name, config, run) =>
    server.registerTool(name, { ...config, annotations, _meta }, async (input) => {
      let data;
      try {
        data = await load();
      } catch (error) {
        console.error("Shrine Map data unavailable", error instanceof Error ? error.message : error);
        return refuse("神社資料暫時讀取不到，請稍後再試。");
      }
      return run(input, data);
    });

  tool(
    "search_shrines",
    {
      title: "搜尋神社與寺廟",
      description:
        "Search shrines and temples in Japan by keyword, area, theme, difficulty, or distance from a point. Returns short entries; call get_shrine for details.",
      inputSchema: z.strictObject({
        query: z.string().trim().max(80).optional().describe("Name (Chinese, Japanese or kana), station, or omamori. Space-separated words must all match."),
        city: z.string().trim().max(20).optional().describe("Area label in Traditional Chinese, e.g. 東京, 京都, 大阪, 北海道"),
        theme: z.string().trim().max(20).optional().describe("Theme in Traditional Chinese, e.g. 戀愛, 學業, 財運, 健康"),
        kind: z.enum(["神社", "寺廟"]).optional(),
        difficulty: z.enum(["輕鬆", "普通", "費力"]).optional().describe("How hard it is to reach: 輕鬆 easy, 普通 medium, 費力 hard"),
        near: z
          .strictObject({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
          .optional()
          .describe("Sort by straight-line distance from this point"),
        limit: z.number().int().min(1).max(30).default(10),
      }),
    },
    ({ query, city, theme, kind, difficulty, near, limit }, { places }) => {
      const wrong =
        choice("地區", city, unique(places.map((p) => p.city))) ??
        choice("主題", theme, unique(places.flatMap((p) => p.themes)));
      if (wrong) return refuse(wrong);
      const found = places
        .filter(
          (p) =>
            (!query || includesAll(placeText(p), query)) &&
            (!city || p.city.includes(city)) &&
            (!theme || p.themes.some((t) => t.includes(theme))) &&
            (!kind || p.kind === kind) &&
            (!difficulty || p.difficulty === difficulty),
        )
        .map((p) => ({ p, km: near && distanceKm(near, p) }));
      if (near) found.sort((a, b) => a.km - b.km);
      return reply({
        total: found.length,
        places: found.slice(0, limit).map(({ p, km }) => ({
          slug: p.slug,
          name: p.name,
          nameJa: p.nameJa,
          kind: p.kind,
          city: p.city,
          area: p.area,
          themes: p.themes,
          summary: p.summary,
          nearestStation: p.nearestStation,
          walkMinutes: p.walkMinutes,
          difficulty: p.difficulty,
          ...(near && { distanceKm: km }),
          url: p.url,
        })),
      });
    },
  );

  tool(
    "get_shrine",
    {
      title: "神社或寺廟的詳細介紹",
      description:
        "Get one place by slug: access, highlights, suggested stay, omamori with prices where published, and current or upcoming festivals and limited items.",
      inputSchema: z.strictObject({ slug: z.string().trim().min(1).max(80).describe("slug from search_shrines or list_shrine_events") }),
    },
    ({ slug }, { places, events }) => {
      const place = places.find((p) => p.slug === slug);
      if (!place) return refuse(`找不到「${slug}」，請先用 search_shrines 查 slug。`);
      const today = japanToday();
      return reply({ ...place, events: events.filter((e) => e.slug === slug && lastDay(e) >= today), notice });
    },
  );

  tool(
    "list_shrine_events",
    {
      title: "祭典與限定御守、御朱印",
      description:
        "List festivals and limited-time omamori, goshuin and goshuin books, soonest first. Dates are Japan time. Defaults to today through the next 30 days.",
      inputSchema: z.strictObject({
        type: z.enum(["御守", "御朱印", "御朱印帳", "祭典・活動"]).optional(),
        city: z.string().trim().max(20).optional().describe("Area label in Traditional Chinese, e.g. 東京, 京都"),
        from: day.optional().describe("YYYY-MM-DD"),
        to: day.optional().describe("YYYY-MM-DD"),
        limit: z.number().int().min(1).max(50).default(20),
      }),
    },
    ({ type, city, from, to, limit }, { places, events, generatedOn }) => {
      const wrong = choice("地區", city, unique(places.map((p) => p.city)));
      if (wrong) return refuse(wrong);
      const today = japanToday();
      // 已經結束的不列，免得有人照著過期資訊出門
      const start = from && from > today ? from : today;
      const end = to ?? addDays(start, 30);
      if (end < start) return refuse("to 不能早於 from，也不能早於今天（日本時間）。");
      const found = events.filter(
        (e) => (!type || e.type === type) && (!city || e.city.includes(city)) && e.start <= end && lastDay(e) >= start,
      );
      return reply({ from: start, to: end, total: found.length, events: found.slice(0, limit), dataGeneratedOn: generatedOn, notice });
    },
  );
  return server;
}

/** 讀資料並暫存；之後讀取失敗就沿用上一份。 */
export function cachedLoader(url, { fetch = globalThis.fetch, now = Date.now, maxAge = 10 * 60_000 } = {}) {
  let saved = null;
  let savedAt = 0;
  return async () => {
    if (saved && now() - savedAt < maxAge) return saved;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(`data.json returned ${response.status}`);
      saved = await response.json();
      savedAt = now();
    } catch (error) {
      if (!saved) throw error;
    }
    return saved;
  };
}
