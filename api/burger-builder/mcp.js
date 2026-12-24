import {
  analyzeLegacyRecipe,
  catalog,
  legacyPublicRecipeRequest,
} from "../../src/lib/burger-integration.js";
import { GET, handleMcpPost } from "../../src/lib/burger-mcp.js";

export { GET };
export const POST = handleMcpPost({
  analyzeRecipe: analyzeLegacyRecipe,
  catalog: catalog,
  recipeRequest: legacyPublicRecipeRequest,
  version: "1.0.0",
});
