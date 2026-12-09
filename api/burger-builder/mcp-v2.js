import {
  analyzePublicRecipe,
  publicCatalog,
  publicRecipeRequest,
} from "../../src/lib/burger-integration.js";
import { GET, handleMcpPost } from "../../src/lib/burger-mcp.js";

export { GET };
export const POST = handleMcpPost({
  analyzeRecipe: analyzePublicRecipe,
  catalog: publicCatalog,
  recipeRequest: publicRecipeRequest,
  version: "2.0.0",
});
