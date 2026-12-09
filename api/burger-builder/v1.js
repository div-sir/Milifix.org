import { analyzeRecipe, catalog, recipeRequest } from "../../src/lib/burger-integration.js";
import {
  getCatalog,
  headCatalog,
  methodNotAllowed,
  OPTIONS,
  postRecipe,
} from "../../src/lib/burger-rest.js";

export const GET = getCatalog(catalog);
export const POST = postRecipe(recipeRequest, analyzeRecipe);
export const HEAD = headCatalog;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
export { OPTIONS };
