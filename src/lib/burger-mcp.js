import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { burgerRetryAfter } from "./burger-public-rate.js";
import { GET, mcpPost } from "./mcp-http.js";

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

export { GET };
export const handleMcpPost = (integration) => mcpPost(() => createServer(integration), "Burger Builder", (request) => burgerRetryAfter(request, "mcp"));
