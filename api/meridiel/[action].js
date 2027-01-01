import { handleJournal } from "../../src/lib/meridiel-journal.js";
import { readShare, writeShare } from "../../src/lib/meridiel-share.js";
import { POST as connector, GET as methodNotAllowed } from "../../src/lib/meridiel-mcp.js";

function dispatch(request, share, mcp) {
  const path = new URL(request.url).pathname.replace(/\/$/, "");
  if (["/api/meridiel/mcp", "/mcp/meridiel"].includes(path)) return mcp(request);
  if (path === "/api/meridiel/share") return share(request);
  if (path === "/mcp/meridiel/journal") return handleJournal("journal",request);
  if (path === "/.well-known/oauth-protected-resource/mcp/meridiel/journal") return handleJournal("resource-info",request);
  if (path === "/.well-known/oauth-authorization-server/api/meridiel") return handleJournal("oauth-info",request);
  return handleJournal(path.match(/^\/api\/meridiel\/([a-z-]+)$/)?.[1],request);
}

export const GET = request => dispatch(request, readShare, methodNotAllowed);
export const POST = request => dispatch(request, writeShare, connector);
