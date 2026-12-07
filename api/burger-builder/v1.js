import { analyzeRecipe, catalog, recipeRequest } from "../../src/lib/burger-integration.js";
import { readJson, RequestError } from "../../src/lib/burger-http.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(body, status = 200, cache = "no-store") {
  return Response.json(body, { status, headers: { ...cors, "Cache-Control": cache } });
}

export function GET() {
  return json(catalog(), 200, "public, max-age=300");
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

export async function POST(request) {
  try {
    const parsed = recipeRequest.safeParse(await readJson(request));
    if (!parsed.success) {
      return json({
        error: "Invalid recipe.",
        issues: parsed.error.issues.map(issue => ({ path: issue.path, message: issue.message })),
      }, 422);
    }
    return json(analyzeRecipe(parsed.data));
  } catch (error) {
    if (error instanceof RequestError) return json({ error: error.message }, error.status);
    if (error instanceof RangeError) return json({ error: error.message }, 422);
    console.error("Burger Builder API failed", error instanceof Error ? error.name : "Unknown error");
    return json({ error: "The recipe could not be processed." }, 500);
  }
}
