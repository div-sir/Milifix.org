import { z } from "zod";
import { analyzePublicRecipe, nutritionUrl, publicRecipeRequest } from "./burger-integration.js";

export const orderName = z.string().trim().min(1).max(40).regex(/^[^\p{Cc}\u2028\u2029]+$/u);
export const orderItem = publicRecipeRequest.extend({
  name: orderName.optional().describe("Optional diner nickname, omitted from the staff ticket."),
});
export const orderRequest = z.strictObject({
  items: z.array(orderItem).min(1).max(20),
});

export function orderCatalog() {
  return {
    apiVersion: "2",
    inputSchema: z.toJSONSchema(orderRequest),
    recipeCatalog: "https://milifix.com/api/burger-builder/v2",
  };
}

export function analyzeOrder({ items }) {
  const burgers = new Map();
  const sides = new Map();
  const excluded = new Set();
  let estimatedKcal = 0;
  const results = items.map(({ name, ...item }, index) => {
    let result;
    try {
      result = analyzePublicRecipe(item);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      throw new RangeError(`Item ${index + 1}: ${error.message}`);
    }

    const [burger, ...lines] = result.englishTicket.split("\n");
    const modifiers = lines.filter((line) => line.startsWith("  • "));
    const burgerDescription = [burger.replace(/^\d+ × /, ""), ...modifiers].join("\n");
    burgers.set(burgerDescription, (burgers.get(burgerDescription) ?? 0) + result.recipe.burgerQuantity);
    for (const line of lines) {
      const match = /^(\d+) × (.+)$/.exec(line);
      if (match) sides.set(match[2], (sides.get(match[2]) ?? 0) + Number(match[1]));
    }
    estimatedKcal += result.calories.estimatedKcal;
    for (const description of result.calories.excluded) excluded.add(description);
    return name === undefined ? result : { ...result, dinerName: name };
  });

  return {
    apiVersion: "2",
    items: results,
    englishTicket: [
      ...Array.from(burgers, ([description, count]) => `${count} × ${description}`),
      ...Array.from(sides, ([description, count]) => `${count} × ${description}`),
    ].join("\n"),
    calories: { estimatedKcal, exact: false, excluded: [...excluded], nutritionUrl },
  };
}
