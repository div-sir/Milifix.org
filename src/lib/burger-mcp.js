import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { readJson, RequestError } from "./burger-http.js";

const trustedOrigins = new Set([
  "https://milifix.com",
  "https://chatgpt.com",
  "https://chat.openai.com",
  "https://claude.ai",
]);
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const securitySchemes = [{ type: "noauth" }];

function result(data, text = JSON.stringify(data)) {
  return { content: [{ type: "text", text }], structuredContent: data };
}

function createServer({ catalog, recipeRequest, analyzeRecipe, version, batch }) {
  const server = new McpServer({ name: "milifix-burger-builder", version });
  server.registerTool(
    "list_burger_options",
    {
      title: "List Burger Builder options",
      description:
        "Get the allowed ingredients, modifiers, preset names, and exact recipe fields. No account or cart access.",
      inputSchema: z.strictObject({}),
      annotations,
      _meta: { securitySchemes },
    },
    () => result(catalog()),
  );

  function addRecipeTool(name, title, description, format) {
    server.registerTool(
      name,
      {
        title,
        description,
        inputSchema: recipeRequest,
        annotations,
        _meta: { securitySchemes },
      },
      (input) => {
        try {
          return format(analyzeRecipe(input));
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          return { isError: true, content: [{ type: "text", text: error.message }] };
        }
      },
    );
  }

  addRecipeTool(
    "validate_burger_recipe",
    "Validate a burger recipe",
    "Validate an ingredient selection, fill omitted fields with website defaults, and return the recipe, resolved name, and URL that opens the draft in Burger Builder.",
    ({ recipe, name, animalStyle, builderUrl }) =>
      result({ recipe, name, animalStyle, builderUrl }),
  );
  addRecipeTool(
    "format_burger_order",
    "Format an English burger order",
    "Format a burger and any selected sides as an English ticket to show restaurant staff. This only prepares a ticket.",
    ({ englishTicket, builderUrl }) => result({ englishTicket, builderUrl }, englishTicket),
  );
  addRecipeTool(
    "estimate_burger_calories",
    "Estimate calories",
    "Estimate calories for the burger and supported sides. The result identifies items excluded from the estimate.",
    ({ calories }) => result(calories),
  );
  if (batch) {
    server.registerTool(
      "format_group_burger_order",
      {
        title: "Format a group burger order",
        description: "Combine multiple recipes into one English staff ticket. Item nicknames are omitted from the ticket.",
        inputSchema: batch.schema,
        annotations,
        _meta: { securitySchemes },
      },
      (input) => {
        try {
          const order = batch.analyze(input);
          return result(order, order.englishTicket);
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          return { isError: true, content: [{ type: "text", text: error.message }] };
        }
      },
    );
  }
  return server;
}

function errorResponse(status, code, message) {
  return Response.json(
    { jsonrpc: "2.0", error: { code, message }, id: null },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export function GET() {
  return new Response(null, {
    status: 405,
    headers: { Allow: "POST", "Cache-Control": "no-store" },
  });
}

export function handleMcpPost(integration) {
  return async function post(request) {
    const origin = request.headers.get("origin");
    if (origin && !trustedOrigins.has(origin))
      return errorResponse(403, -32000, "Origin not allowed.");

    let server;
    try {
      const parsedBody = await readJson(request);
      server = createServer(integration);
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
        "Burger Builder MCP failed",
        error instanceof Error ? error.name : "Unknown error",
      );
      return errorResponse(500, -32603, "Internal error.");
    } finally {
      await server?.close();
    }
  };
}
