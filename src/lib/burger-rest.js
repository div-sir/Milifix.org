import { burgerRetryAfter } from "./burger-public-rate.js";
import { readJson, RequestError } from "./burger-http.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Expose-Headers": "Retry-After",
};

function json(body, status = 200, cache = "no-store", headers = {}) {
  return Response.json(body, { status, headers: { ...cors, "Cache-Control": cache, ...headers } });
}

export function getCatalog(catalog) {
  return () => json(catalog(), 200, "public, max-age=300");
}

export function methodNotAllowed() {
  return json({ error: "Method not allowed." }, 405, "no-store", { Allow: "GET, HEAD, POST, OPTIONS" });
}

export function headCatalog() {
  return new Response(null, {
    status: 200,
    headers: {
      ...cors,
      "Cache-Control": "public, max-age=300",
      "Content-Type": "application/json",
    },
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

export function postRecipe(schema, analyze, invalidMessage = "Invalid recipe.") {
  return async function post(request) {
    try {
      const retryAfter = await burgerRetryAfter(request, "rest");
      if (retryAfter) {
        return json({ error: "Too many requests." }, 429, "no-store", { "Retry-After": String(retryAfter) });
      }
      const parsed = schema.safeParse(await readJson(request));
      if (!parsed.success) {
        return json(
          {
            error: invalidMessage,
            issues: parsed.error.issues.map((issue) => ({
              path: issue.path,
              message: issue.message,
            })),
          },
          422,
        );
      }
      return json(analyze(parsed.data));
    } catch (error) {
      if (error instanceof RequestError) return json({ error: error.message }, error.status);
      if (error instanceof RangeError) return json({ error: error.message }, 422);
      console.error(
        "Burger Builder API failed",
        error instanceof Error ? error.name : "Unknown error",
      );
      return json({ error: "The recipe could not be processed." }, 500);
    }
  };
}
