import { analyzeOrder, orderCatalog, orderRequest } from "../../src/lib/burger-orders.js";
import {
  getCatalog,
  headCatalog,
  methodNotAllowed,
  OPTIONS,
  postRecipe,
} from "../../src/lib/burger-rest.js";

export const GET = getCatalog(orderCatalog);
export const POST = postRecipe(orderRequest, analyzeOrder, "Invalid order.");
export const HEAD = headCatalog;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
export { OPTIONS };
