import {
  analyzePublicRecipe,
  publicCatalog,
  publicRecipeRequest,
} from "../../src/lib/burger-integration.js";
import {
  getCatalog,
  headCatalog,
  methodNotAllowed,
  OPTIONS,
  postRecipe,
} from "../../src/lib/burger-rest.js";

export const GET = getCatalog(publicCatalog);
export const POST = postRecipe(publicRecipeRequest, analyzePublicRecipe);
export const HEAD = headCatalog;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
export { OPTIONS };
