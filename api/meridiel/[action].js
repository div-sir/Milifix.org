// Keep sharing and the stateless MCP in one function, on separate routes.
import { readShare, writeShare } from "../../src/lib/meridiel-share.js";
import { POST as connector, GET as methodNotAllowed } from "../../src/lib/meridiel-mcp.js";

function dispatch(request, share, mcp) {
  const path = new URL(request.url).pathname.replace(/\/$/, "");
  if (["/api/meridiel/mcp", "/mcp/meridiel"].includes(path)) return mcp(request);
  if (path === "/api/meridiel/share") return share(request);
  return new Response(null, { status: 404 });
}

export const GET = request => dispatch(request, readShare, methodNotAllowed);
export const POST = request => dispatch(request, writeShare, connector);
