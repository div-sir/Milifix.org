import {
  analyzePublicRecipe,
  publicCatalog,
  publicRecipeRequest,
} from "../../src/lib/burger-integration.js";
import { GET, handleMcpPost } from "../../src/lib/burger-mcp.js";

import { analyzeOrder, orderRequest } from "../../src/lib/burger-orders.js";

export { GET };
export const POST = handleMcpPost({
  analyzeRecipe: analyzePublicRecipe,
  catalog: publicCatalog,
  recipeRequest: publicRecipeRequest,
  batch: { schema: orderRequest, analyze: analyzeOrder },
  version: "2.0.0",
});
