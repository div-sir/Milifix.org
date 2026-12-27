// /api/shrine-map/mcp 與 /api/shrine-map/feedback 共用一支函式：Vercel 免費方案每次部署最多 12 支。
import { postFeedback } from "./_feedback.js";
import { GET, mcpPost } from "../../src/lib/mcp-http.js";
import { cachedLoader, createShrineServer } from "../../src/lib/shrine-mcp.js";

// 預覽環境讀自己那一版的資料，其餘讀正式網站
const site = process.env.VERCEL_ENV === "preview" ? `https://${process.env.VERCEL_URL}` : "https://milifix.com";
const load = cachedLoader(`${site}/shrine-map/data.json`);

export { GET };
const postMcp = mcpPost(() => createShrineServer(load), "Shrine Map");

export const POST = (request) =>
  new URL(request.url, site).pathname.endsWith("/feedback") ? postFeedback(request) : postMcp(request);
