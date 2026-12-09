import { analyzeRecipe, catalog, recipeRequest } from "../../src/lib/burger-integration.js";
import { GET, handleMcpPost } from "../../src/lib/burger-mcp.js";

export { GET };
export const POST = handleMcpPost({
  analyzeRecipe: analyzeRecipe,
  catalog: catalog,
  recipeRequest: recipeRequest,
  version: "1.0.0",
});
