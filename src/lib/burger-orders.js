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
    recipeCatalog: "https://milifix.com/api/burger.builder/v2",
  };
}

/** Items without a burgerQuantity in their recipe contain only fries or drinks. */
export function combineTickets(items) {
  const burgers = new Map();
  const sides = new Map();
  for (const { recipe, englishTicket } of items) {
    const lines = englishTicket.split("\n");
    if (recipe?.burgerQuantity) {
      const burger = lines.shift();
      const modifiers = lines.filter((line) => line.startsWith("  • "));
      const description = [burger.replace(/^\d+ × /, ""), ...modifiers].join("\n");
      burgers.set(description, (burgers.get(description) ?? 0) + recipe.burgerQuantity);
    }
    for (const line of lines) {
      const match = /^(\d+) × (.+)$/.exec(line);
      if (match) sides.set(match[2], (sides.get(match[2]) ?? 0) + Number(match[1]));
    }
  }
  return [...burgers, ...sides].map(([description, count]) => `${count} × ${description}`).join("\n");
}

export function analyzeOrder({ items }) {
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

    estimatedKcal += result.calories.estimatedKcal;
    for (const description of result.calories.excluded) excluded.add(description);
    return name === undefined ? result : { ...result, dinerName: name };
  });

  return {
    apiVersion: "2",
    items: results,
    englishTicket: combineTickets(results),
    calories: { estimatedKcal, exact: false, excluded: [...excluded], nutritionUrl },
  };
}
