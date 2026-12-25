import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { describe, expect, it } from "vitest";
import { GET as getCatalog, POST as postRecipe } from "../api/burger-builder/v1.js";
import { GET as getPublicCatalog, POST as postPublicRecipe, PATCH } from "../api/burger-builder/v2.js";
import { POST as postPublicMcp } from "../api/burger-builder/mcp-v2.js";
import { GET as getMcp, POST as postMcp } from "../api/burger-builder/mcp.js";
import { analyzeRecipe } from "../src/lib/burger-integration.js";
import { fresh, setCheckedChoice, setFryToppings, sharedPublicRecipe, sharedRecipe, ticket, validate } from "../public/burger-builder/recipe.js";

const apiUrl = "https://milifix.com/api/burger-builder/v1";
const mcpUrl = new URL("https://milifix.com/api/burger-builder/mcp");
const request = (url: string | URL, body: string, headers: Record<string, string> = {}) =>
  new Request(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body });
const sharedDraft = (link: string) => {
  const url = new URL(link);
  expect(url.search).toBe("");
  const fragment = new URLSearchParams(url.hash.slice(1));
  return sharedPublicRecipe(JSON.parse(fragment.get("recipeV2")!))!;
};

describe("Burger Builder HTTP API", () => {
  it("publishes a versioned catalog and defaults", async () => {
    const response = getCatalog();
    const data = await response.json();
    expect(data.apiVersion).toBe("1");
    expect(data.defaults).toMatchObject({ meat: 2, cheese: 2 });
    for (const field of ["rawOnionExplicit", "vegSide", "tomatoVegSide"]) {
      expect(data.defaults).not.toHaveProperty(field);
      expect(data.choices).not.toHaveProperty(field);
      expect(data.inputSchema.properties.recipe.properties).not.toHaveProperty(field);
    }
    expect(data.choices.veg).toContain("Chopped chilies");
    expect(data.inputSchema.properties.recipe.additionalProperties).toBe(false);
  });

  it("returns the same ticket as the browser and opens the resolved draft", async () => {
    const response = await postRecipe(request(apiUrl, JSON.stringify({
      preset: "animal-style", recipe: { veg: ["Lettuce"], fries: "Regular fries" },
    })));
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.name).toBe("Double-Double, Animal Style");
    expect(data.englishTicket).toContain("No tomato");
    expect(data.englishTicket).toContain("Regular fries");
    expect(data.englishTicket).toBe(ticket(sharedDraft(data.builderUrl)));
    expect(data.calories.exact).toBe(false);
    expect(sharedDraft(data.builderUrl)).toMatchObject(data.recipe);
    for (const field of ["rawOnionExplicit", "vegSide", "tomatoVegSide"]) {
      expect(data.recipe).not.toHaveProperty(field);
      expect(new URL(data.builderUrl).hash).not.toContain(field);
    }
  });

  it("accepts all four Drink Cup sizes and preserves Small in the ticket and shared draft", async () => {
    const catalog = await getPublicCatalog().json();
    expect(catalog.choices.size).toEqual(["Small", "Regular", "Large", "Extra large"]);

    const body = JSON.stringify({ recipe: { drink: "Drink Cup", size: "Small", drinkQuantity: 2 } });
    const response = await postPublicRecipe(request(apiUrl, body));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.englishTicket).toContain("2 × Small Drink Cup");
    expect(sharedDraft(result.builderUrl)).toMatchObject({ drink: "Drink Cup", size: "Small" });

    const shake = JSON.stringify({ recipe: { drink: "Vanilla Shake", size: "Small" } });
    expect((await postPublicRecipe(request(apiUrl, shake))).status).toBe(422);
  });

  it("accepts old REST v1 requests and returns the public vegetable placement", async () => {
    const response = await postRecipe(request(apiUrl, JSON.stringify({
      recipe: { bun: "Tomato wrap", tomatoVegSide: ["Lettuce"], rawOnionExplicit: true },
    })));
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.recipe).toMatchObject({ meat: 2, vegetablesOnSide: ["Lettuce"] });
    expect(data.recipe).not.toHaveProperty("tomatoVegSide");
    expect(data.recipe).not.toHaveProperty("rawOnionExplicit");
    expect(sharedDraft(data.builderUrl).tomatoVegSide).toEqual(["Lettuce"]);
    expect(data.englishTicket).toContain("Tomato in the burger");
  });

  it("rejects unknown choices, invalid presets, and malformed or oversized requests", async () => {
    expect((await postRecipe(request(apiUrl, '{"recipe":{"bun":"unknown"}}'))).status).toBe(422);
    expect((await postRecipe(request(apiUrl, '{"recipe":{"meat":0},"preset":"animal-style"}'))).status).toBe(422);
    expect((await postRecipe(request(apiUrl, "{"))).status).toBe(400);
    expect((await postRecipe(request(apiUrl, " ".repeat(17 * 1024)))).status).toBe(413);
    expect((await postRecipe(request(apiUrl, "{}", { "Content-Type": "text/plain" }))).status).toBe(415);
  });

  it("keeps the defaults and exclusions consistent with the builder", () => {
    expect(analyzeRecipe({ recipe: {} }).calories.estimatedKcal).toBe(610);
    expect(analyzeRecipe({ recipe: { drink: "Drink Cup" } }).calories.excluded).toEqual(["Drink Cup"]);
    const wrap = analyzeRecipe({ recipe: { bun: "Tomato wrap", tomatoVegSide: ["Lettuce"] } });
    expect(wrap.englishTicket).toContain("Tomato in the burger");
    expect(wrap.englishTicket).not.toContain("Lettuce on the side");
  });

  it("keeps base vegetables and extra portions in sync across edits and legacy recipes", () => {
    const recipe = fresh();
    setCheckedChoice(recipe, "veg", "Lettuce", false);
    setCheckedChoice(recipe, "extra", "Extra lettuce", true);
    expect(ticket(recipe)).toContain("Extra lettuce");
    expect(ticket(recipe)).not.toContain("No lettuce");
    setCheckedChoice(recipe, "veg", "Lettuce", false);
    expect(ticket(recipe)).not.toContain("Extra lettuce");
    expect(analyzeRecipe({ recipe: { veg: [], extra: ["Extra tomato", "Extra pickles"] } }).recipe.veg)
      .toEqual(["Tomato", "Pickles"]);
    expect(analyzeRecipe({ recipe: { spread: "None", extra: ["Side of spread"] } }).englishTicket)
      .toContain("Side of spread");
  });

  it("rejects empty burgers even when the recipe has sides", async () => {
    const recipe = { bun: "No bun", meat: 0, cheese: 0, onions: [], veg: [], spread: "None", fries: "Regular fries" };
    expect((await postRecipe(request(apiUrl, JSON.stringify({ recipe })))).status).toBe(422);
    expect(analyzeRecipe({ recipe: { ...recipe, cheese: 1 } }).name).toBe("Grilled Cheese, No Bun");
  });

  it("recognizes manually selected Animal Style ingredients without treating mustard sauce as mustard-fried meat", () => {
    const recipe = { cook: "Mustard fried", spread: "Extra", onions: ["Chopped grilled onion"], veg: ["Pickles"] };
    const result = analyzeRecipe({ recipe });
    expect(result.name).toBe("Double-Double, Animal Style");
    expect(result.modifiers).not.toContain("Chopped grilled onion");
    expect(analyzeRecipe({ recipe: { ...recipe, cook: "Regular", mustard: "Extra" } }).animalStyle).toBe(false);
  });

  it("accepts preset-only requests and returns the actual Animal Style onions and calories", async () => {
    const response = await postRecipe(request(apiUrl, '{"preset":"animal-style"}'));
    expect(response.status).toBe(200);
    const order = await response.json();
    expect(order.recipe.onions).toEqual(["Chopped grilled onion"]);
    expect(order.englishTicket).toBe("1 × Double-Double, Animal Style");
    expect(sharedDraft(order.builderUrl).onions)
      .toEqual(["Chopped grilled onion"]);
    const withRaw = analyzeRecipe({ preset: "animal-style", recipe: { onions: ["Raw whole onion"] } });
    expect(withRaw.englishTicket).toContain("Raw whole onion");
    expect(withRaw.calories.estimatedKcal).toBe(order.calories.estimatedKcal + 5);
    expect(analyzeRecipe({ preset: "protein-style" }).name).toBe("Double-Double, Protein Style");
    expect(analyzeRecipe({ preset: "flying-dutchman" }).englishTicket).toMatch(/^1 × Flying Dutchman/);
  });

  it("rejects bad shared values, keeps older valid links, and preserves lettuce wraps", () => {
    expect(sharedRecipe({ meat: 99, onions: [] })).toBeNull();
    expect(sharedRecipe({ bun: "Pizza" })).toBeNull();
    expect(sharedRecipe({ bun: "Protein Style", veg: [] })).toBeNull();
    expect(sharedRecipe({ sauce: "Extra spread", ketchup: false })?.spread).toBe("Extra");
    const order = analyzeRecipe({ recipe: { bun: "Protein Style", veg: [] } });
    expect(order.recipe.veg).toContain("Lettuce");
    expect(order.englishTicket).not.toContain("No lettuce");
    expect(analyzeRecipe({ preset: "protein-style" }).calories.estimatedKcal).toBe(460);
    expect(analyzeRecipe({ preset: "protein-style", recipe: { onions: [] } }).calories.estimatedKcal).toBe(455);
    expect(analyzeRecipe({ recipe: { meat: 4, cheese: 4 } }).englishTicket).toMatch(/^1 × 4-by-4\b/);
  });

  it("resolves manual Animal Style fries and keeps drink quantities independent", () => {
    const recipe = { fries: "Regular fries", frytoppings: ["Spread", "Grilled onion", "Cheese"],
      frycook: "Light well", drink: "Neapolitan Shake", size: "Large", drinkQty: 2, qty: 3 };
    const order = analyzeRecipe({ recipe });
    expect(order.recipe.fries).toBe("Animal Style fries");
    expect(order.englishTicket).toContain("1 × Animal Style fries, Light well\n2 × Large Neapolitan Shake");
    const withoutFries = analyzeRecipe({ recipe: { ...recipe, fries: "No fries" } });
    expect(withoutFries.englishTicket).not.toContain("fries");
  });

  it("omits the Flying Dutchman's implied removals and lists extra pickles once", () => {
    const dutchman = analyzeRecipe({ preset: "flying-dutchman" });
    expect(dutchman.englishTicket).toBe("1 × Flying Dutchman");
    const withSide = analyzeRecipe({ preset: "flying-dutchman", recipe: { extra: ["Side of spread"] } });
    expect(withSide.englishTicket).toBe("1 × Flying Dutchman\n  • Side of spread");
    const plainBurger = analyzeRecipe({ recipe: { ...dutchman.recipe, bun: "Regular bun" } });
    expect(plainBurger.englishTicket).toContain("  • No spread");
    const order = analyzeRecipe({ recipe: { veg: ["Lettuce", "Tomato", "Pickles"], extra: ["Extra pickles"] } });
    expect(order.englishTicket).toContain("  • Extra pickles");
    expect(order.englishTicket).not.toContain("  • Pickles");
    expect(analyzeRecipe({ recipe: { drink: "Root Beer Float" } }).calories.excluded).toEqual(["Root Beer Float"]);
  });
});

describe("Burger Builder MCP", () => {
  it("connects with the official client, discovers four tools and returns a staff ticket", async () => {
    const client = new Client({ name: "burger-integration-test", version: "1.0.0" });
    const transport = new StreamableHTTPClientTransport(mcpUrl, {
      fetch: async (input, init) => {
        const message = new Request(input, init);
        return message.method === "POST" ? postMcp(message) : getMcp();
      },
    });
    try {
      await client.connect(transport);
      const list = await client.listTools();
      expect(list.tools.map(tool => tool.name)).toEqual([
        "list_burger_options", "validate_burger_recipe", "format_burger_order", "estimate_burger_calories",
      ]);
      expect(list.tools.every(tool => tool.annotations?.readOnlyHint)).toBe(true);
      const result = await client.callTool({
        name: "format_burger_order",
        arguments: { preset: "animal-style" },
      });
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toMatchObject({ englishTicket: "1 × Double-Double, Animal Style" });
      const checked = await client.callTool({
        name: "validate_burger_recipe",
        arguments: { recipe: { bun: "Tomato wrap", vegetablesOnSide: ["Lettuce"] } },
      });
      expect(checked.structuredContent).toMatchObject({ recipe: { meat: 2, vegetablesOnSide: ["Lettuce"] } });
      expect(checked.structuredContent).not.toHaveProperty("recipe.vegSide");
      expect(checked.structuredContent).not.toHaveProperty("recipe.rawOnionExplicit");
    } finally {
      await client.close();
    }
  });

  it("rejects untrusted browser origins", async () => {
    const response = await postMcp(request(mcpUrl, "{}", { Origin: "https://invalid.example" }));
    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});


describe("Burger Builder public integrations", () => {
  it("publishes canonical fields and round-trips a recipe with side vegetables and fries extras", async () => {
    const catalog = await getPublicCatalog().json();
    const schema = catalog.inputSchema.properties.recipe.properties;
    expect(Object.keys(schema)).toEqual(expect.arrayContaining([
      "patties", "fryToppings", "fryCook", "fryExtra", "burgerQuantity", "drinkQuantity", "vegetablesOnSide",
    ]));
    const recipe = { bun: "Tomato wrap", patties: 3, vegetablesOnSide: ["Lettuce"], fryExtra: ["Extra cheese"] };
    const response = await postPublicRecipe(request(apiUrl.replace("v1", "v2"), JSON.stringify({ recipe })));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.recipe).toMatchObject({ ...recipe, fryToppings: ["Cheese"] });
    const fragment = new URLSearchParams(new URL(result.builderUrl).hash.slice(1));
    const decoded = JSON.parse(fragment.get("recipeV2")!);
    expect(decoded).toEqual(result.recipe);
    expect(sharedPublicRecipe(decoded)?.tomatoVegSide).toEqual(["Lettuce"]);
    expect(result.englishTicket).toContain("Tomato in the burger");
    for (const field of ["meat", "frytoppings", "drinkQty", "rawOnionExplicit", "vegSide", "tomatoVegSide"]) {
      expect(schema).not.toHaveProperty(field);
      expect(decoded).not.toHaveProperty(field);
    }
    expect((await postPublicRecipe(request(apiUrl, '{"recipe":{"rawOnionExplicit":true}}'))).status).toBe(422);
  });

  it("keeps fries extras and toppings in sync and respects No fries", () => {
    const recipe = validate({ fries: "Regular fries" });
    setCheckedChoice(recipe, "fryextra", "Extra cheese", true);
    expect(recipe.frytoppings).toEqual(["Cheese"]);
    expect(recipe.fries).toBe("Cheese fries");
    setFryToppings(recipe, []);
    expect(recipe.fryextra).toEqual([]);
    const skipped = analyzeRecipe({ recipe: { fries: "No fries", fryextra: ["Extra cheese"] } });
    expect(skipped.englishTicket).not.toContain("fries");
  });

  it("responds to unsupported standard methods with JSON, CORS and Allow", async () => {
    const response = PATCH();
    expect(response.status).toBe(405);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("allow")).toContain("POST");
    expect(await response.json()).toEqual({ error: "Method not allowed." });
  });

  it("accepts the public field names in the new MCP tools", async () => {
    const client = new Client({ name: "burger-public-test", version: "1.0.0" });
    const transport = new StreamableHTTPClientTransport(new URL("https://milifix.com/api/burger-builder/mcp-v2"), {
      fetch: async (input, init) => {
        const message = new Request(input, init);
        return message.method === "POST" ? postPublicMcp(message) : getMcp();
      },
    });
    await client.connect(transport);
    try {
      const result = await client.callTool({ name: "validate_burger_recipe", arguments: { recipe: { patties: 3 } } });
      expect(result.structuredContent).toMatchObject({ recipe: { patties: 3 } });
      expect(result.structuredContent).not.toHaveProperty("recipe.rawOnionExplicit");
    } finally {
      await client.close();
    }
  });
});

describe("Burger Builder batch API", () => {
  it("groups identical meals and leaves diner names out of the staff ticket and recipe URLs", async () => {
    const { POST } = await import("../api/burger-builder/orders.js");
    const response = await POST(request("https://milifix.com/api/burger-builder/v2/orders", JSON.stringify({
      items: [
        { name: " Amy ", preset: "animal-style", recipe: { fries: "Regular fries" } },
        { name: "Sam", preset: "animal-style", recipe: { fries: "Regular fries" } },
      ],
    })));
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.englishTicket).toBe("2 × Double-Double, Animal Style\n2 × Regular fries");
    expect(data.items.map((item: { dinerName: string }) => item.dinerName)).toEqual(["Amy", "Sam"]);
    expect(data.items[0].builderUrl).not.toContain("Amy");
    expect(data.calories.estimatedKcal).toBe(2040);
  });

  it("identifies which item has invalid data", async () => {
    const { POST } = await import("../api/burger-builder/orders.js");
    const response = await POST(request(apiUrl, '{"items":[{},{"recipe":{"patties":99}}]}'));
    expect(response.status).toBe(422);
    expect((await response.json()).issues[0].path).toEqual(["items", 1, "recipe", "patties"]);
  });
});
