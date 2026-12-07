import { z } from "zod";
import {
  animalStyle, applyAnimalStyle, choices, defaults, effectiveOnions, estimateCalories,
  hasBurgerIngredients, name, staffMods, ticket, validate,
} from "../../public/burger-builder/recipe.js";

export const apiVersion = "1";
export const builderUrl = "https://milifix.com/burger-builder/";
export const nutritionUrl = "https://www.in-n-out.com/menu/nutrition-info";
const presetNames = ["animal-style", "protein-style", "flying-dutchman"];

const recipeFields = Object.fromEntries(Object.entries(defaults).map(([key, value]) => {
  if (choices[key]) {
    const option = z.enum(choices[key]);
    return [key, (Array.isArray(value) ? z.array(option).max(choices[key].length) : option).optional()];
  }
  if (typeof value === "boolean") return [key, z.boolean().optional()];
  const count = key === "qty" || key === "drinkQty";
  return [key, z.number().int().min(count ? 1 : 0).max(count ? 10 : 4).optional()];
}));

export const recipeRequest = z.strictObject({
  recipe: z.strictObject(recipeFields).optional().describe("Optional recipe fields from list_burger_options. Unspecified fields use the selected preset or the builder defaults."),
  preset: z.enum(presetNames).optional().describe("Choose Animal Style, Protein Style lettuce wrap, or the bunless two-patty, two-cheese Flying Dutchman."),
});

export function catalog() {
  return {
    apiVersion,
    defaults,
    choices,
    presets: presetNames,
    inputSchema: z.toJSONSchema(recipeRequest),
    builderUrl,
    nutritionUrl,
  };
}

/** @param {{ recipe?: object, preset?: string }} request */
export function analyzeRecipe({ recipe = {}, preset }) {
  if (recipe.rawOnionExplicit === undefined && recipe.onions?.includes("Raw whole onion")) {
    recipe = { ...recipe, rawOnionExplicit: true };
  }
  if (!recipe.fries && recipe.frytoppings?.length) {
    recipe = { ...recipe, fries: "Regular fries" };
  }
  let presetRecipe = {};
  if (preset === "protein-style") presetRecipe = { bun: "Protein Style" };
  if (preset === "flying-dutchman") presetRecipe = {
    bun: "No bun", meat: 2, cheese: 2, onions: [], veg: [],
    spread: "None", ketchup: "None", mustard: "None",
  };
  let normalized = validate({ ...presetRecipe, ...recipe });
  if (preset === "animal-style") {
    if (!normalized.meat) throw new RangeError("Animal Style requires at least one beef patty.");
    normalized = applyAnimalStyle(normalized);
  }
  normalized.onions = effectiveOnions(normalized);
  if (!hasBurgerIngredients(normalized)) throw new RangeError("Add at least one burger ingredient. Sauces and sides alone do not make a burger.");

  const estimate = estimateCalories(normalized);
  const url = new URL(builderUrl);
  url.hash = new URLSearchParams({ recipe: JSON.stringify(normalized) }).toString();
  return {
    apiVersion,
    recipe: normalized,
    name: name(normalized),
    animalStyle: animalStyle(normalized),
    modifiers: staffMods(normalized),
    englishTicket: ticket(normalized),
    calories: {
      estimatedKcal: estimate.total,
      exact: false,
      excluded: estimate.unknownDrink ? [normalized.drink] : [],
      nutritionUrl,
    },
    builderUrl: url.href,
  };
}
