import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { readJson, RequestError } from "./burger-http.js";

const trustedOrigins = new Set([
  "https://milifix.com",
  "https://chatgpt.com",
  "https://chat.openai.com",
  "https://claude.ai",
]);

function errorResponse(status, code, message, headers = {}) {
  return Response.json(
    { jsonrpc: "2.0", error: { code, message }, id: null },
    {
      status,
      headers: { "Cache-Control": "no-store", ...headers },
    },
  );
}

export function GET() {
  return new Response(null, {
    status: 405,
    headers: { Allow: "POST", "Cache-Control": "no-store" },
  });
}

/** 無狀態的 MCP（Streamable HTTP）端點：每個請求建一個 server，用完就關。 */
export function mcpPost(createServer, label, retryAfterFor) {
  return async function post(request) {
    const origin = request.headers.get("origin");
    if (origin && !trustedOrigins.has(origin))
      return errorResponse(403, -32000, "Origin not allowed.");

    let server;
    try {
      const retryAfter = await retryAfterFor?.(request);
      if (retryAfter) {
        return errorResponse(429, -32000, "Too many requests.", { "Retry-After": String(retryAfter) });
      }
      const parsedBody = await readJson(request);
      server = createServer();
      const transport = new WebStandardStreamableHTTPServerTransport({
        enableJsonResponse: true,
      });
      await server.connect(transport);
      const response = await transport.handleRequest(request, { parsedBody });
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-store");
      return new Response(response.body, { status: response.status, headers });
    } catch (error) {
      if (error instanceof RequestError) {
        return errorResponse(error.status, error.status === 400 ? -32700 : -32000, error.message);
      }
      console.error(
        `${label} MCP failed`,
        error instanceof Error ? error.name : "Unknown error",
      );
      return errorResponse(500, -32603, "Internal error.");
    } finally {
      await server?.close();
    }
  };
}
