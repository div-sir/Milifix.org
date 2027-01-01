// Share this function with TRAVEL to stay within the existing 12-function deployment.
import fs from "node:fs/promises";
import { join } from "node:path";
import { postShrineMail } from "./_feedback.js";
import { GET, mcpPost } from "../../src/lib/mcp-http.js";
import { createTravelServer } from "../../src/lib/travel-mcp.js";
import { cachedLoader, createShrineServer } from "../../src/lib/shrine-mcp.js";

// 預覽環境讀自己那一版的資料，其餘讀正式網站
const site = process.env.VERCEL_ENV === "preview" ? `https://${process.env.VERCEL_URL}` : "https://milifix.com";
const load = cachedLoader(`${site}/shrine-map/data.json`);

export { GET };
const postMcp = mcpPost(() => createShrineServer(load), "Shrine Map");

// Use the exact snapshot from this build, including on protected previews.
// Do not make a second HTTP request or forward any client credentials.
let travelSnapshot;
async function loadTravel() {
  if (!travelSnapshot) {
    const file = join(process.cwd(), "dist/zh/travel/data.json");
    travelSnapshot = JSON.parse(await fs.readFile(file, "utf8"));
  }
  return travelSnapshot;
}
const postTravel = mcpPost(() => createTravelServer(loadTravel), "TRAVEL");

export function POST(request) {
  // Both the public URL and the rewritten function path end with the service name.
  const path = new URL(request.url, site).pathname.replace(/\/$/, "");
  if (path.endsWith("/travel")) return postTravel(request);
  if (path.endsWith("/feedback")) return postShrineMail(request, "feedback");
  if (path.endsWith("/submit")) return postShrineMail(request, "submission");
  return postMcp(request);
}
