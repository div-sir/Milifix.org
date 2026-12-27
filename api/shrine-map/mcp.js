import { GET, mcpPost } from "../../src/lib/mcp-http.js";
import { cachedLoader, createShrineServer } from "../../src/lib/shrine-mcp.js";

// 預覽環境讀自己那一版的資料，其餘讀正式網站
const site = process.env.VERCEL_ENV === "preview" ? `https://${process.env.VERCEL_URL}` : "https://milifix.com";
const load = cachedLoader(`${site}/shrine-map/data.json`);

export { GET };
export const POST = mcpPost(() => createShrineServer(load), "Shrine Map");
