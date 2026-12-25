import { z } from "zod";
import {
  animalStyle,
  applyAnimalStyle,
  choices,
  defaults,
  effectiveOnions,
  estimateCalories,
  hasBurgerIngredients,
  name,
  staffMods,
  ticket,
  validate,
  fromPublicRecipe,
  publicRecipeAliases,
  publicRecipe,
} from "../../public/burger-builder/recipe.js";

export const apiVersion = "1";
export const builderUrl = "https://milifix.com/burger-builder/";
export const nutritionUrl = "https://www.in-n-out.com/menu/nutrition-info";
const presetNames = ["animal-style", "protein-style", "flying-dutchman"];

const recipeFields = Object.fromEntries(
  Object.entries(defaults).map(([key, value]) => {
    if (choices[key]) {
      const option = z.enum(choices[key]);
      return [
        key,
        (Array.isArray(value) ? z.array(option).max(choices[key].length) : option).optional(),
      ];
    }
    if (typeof value === "boolean") return [key, z.boolean().optional()];
    const count = key === "qty" || key === "drinkQty";
    return [
      key,
      z
        .number()
        .int()
        .min(count ? 1 : 0)
        .max(count ? 10 : 4)
        .optional(),
    ];
  }),
);

export const recipeRequest = z.strictObject({
  recipe: z
    .strictObject(recipeFields)
    .optional()
    .describe(
      "Optional recipe fields from list_burger_options. Unspecified fields use the selected preset or the builder defaults.",
    ),
  preset: z
    .enum(presetNames)
    .optional()
    .describe(
      "Choose Animal Style, Protein Style lettuce wrap, or the bunless two-patty, two-cheese Flying Dutchman.",
    ),
});

const publicFields = Object.fromEntries(
  Object.keys(publicRecipe(defaults))
    .concat("vegetablesOnSide")
    .map((key) => [key, recipeFields[publicRecipeAliases[key] ?? key]]),
);
export const publicRecipeRequest = recipeRequest.extend({
  recipe: z
    .strictObject(publicFields)
    .optional()
    .describe("Optional public recipe fields. Omitted fields use the preset or builder defaults."),
});

const legacyPublicFields = legacyFieldNames(publicFields);

// REST v1 can still read existing request bodies. Discovery and MCP advertise only public fields.
export const legacyPublicRecipeRequest = recipeRequest.extend({
  recipe: z.strictObject(legacyPublicFields).optional(),
});
export const legacyCompatibleRecipeRequest = recipeRequest.extend({
  recipe: z
    .strictObject({ ...recipeFields, vegetablesOnSide: publicFields.vegetablesOnSide })
    .optional(),
});

function legacyFieldNames(recipe) {
  return Object.fromEntries(
    Object.entries(recipe).map(([key, value]) => [
      key === "vegetablesOnSide" ? key : (publicRecipeAliases[key] ?? key),
      value,
    ]),
  );
}

function integrationCatalog(version, recipe, options, request) {
  return {
    apiVersion: version,
    defaults: recipe,
    choices: options,
    presets: presetNames,
    inputSchema: z.toJSONSchema(request),
    builderUrl,
    nutritionUrl,
  };
}

export function publicCatalog() {
  return integrationCatalog(
    "2",
    publicRecipe(defaults),
    {
      ...publicRecipe(choices),
      vegetablesOnSide: choices.vegSide,
    },
    publicRecipeRequest,
  );
}

export function catalog() {
  const current = publicCatalog();
  return integrationCatalog(
    "1",
    legacyFieldNames(current.defaults),
    legacyFieldNames(current.choices),
    legacyPublicRecipeRequest,
  );
}

function publicResult(result, version) {
  const normalized = publicRecipe(result.recipe);
  const url = new URL(builderUrl);
  url.hash = new URLSearchParams({ recipeV2: JSON.stringify(normalized) }).toString();
  return {
    ...result,
    apiVersion: version,
    recipe: version === "1" ? legacyFieldNames(normalized) : normalized,
    builderUrl: url.href,
  };
}

export function analyzePublicRecipe({ recipe = {}, preset }) {
  return publicResult(analyzeRecipe({ recipe: fromPublicRecipe(recipe), preset }), "2");
}

export function analyzeLegacyRecipe({ recipe = {}, preset }) {
  const { vegetablesOnSide, ...legacy } = recipe;
  if (vegetablesOnSide !== undefined) {
    legacy[legacy.bun === "Tomato wrap" ? "tomatoVegSide" : "vegSide"] = vegetablesOnSide;
  }
  return publicResult(analyzeRecipe({ recipe: legacy, preset }), "1");
}

/** @param {{ recipe?: object, preset?: string }} request */
export function analyzeRecipe({ recipe = {}, preset }) {
  if (recipe.size === "Small" && recipe.drink !== "Drink Cup") {
    throw new RangeError("Small size is available for Drink Cup only.");
  }
  if (recipe.rawOnionExplicit === undefined && recipe.onions?.includes("Raw whole onion")) {
    recipe = { ...recipe, rawOnionExplicit: true };
  }
  if (!recipe.fries && (recipe.frytoppings?.length || recipe.fryextra?.length)) {
    recipe = { ...recipe, fries: "Regular fries" };
  }
  let presetRecipe = {};
  if (preset === "protein-style") presetRecipe = { bun: "Protein Style" };
  if (preset === "flying-dutchman")
    presetRecipe = {
      bun: "No bun",
      meat: 2,
      cheese: 2,
      onions: [],
      veg: [],
      spread: "None",
      ketchup: "None",
      mustard: "None",
    };
  let normalized = validate({ ...presetRecipe, ...recipe });
  if (preset === "animal-style") {
    if (!normalized.meat) throw new RangeError("Animal Style requires at least one beef patty.");
    normalized = applyAnimalStyle(normalized);
  }
  normalized.onions = effectiveOnions(normalized);
  if (!hasBurgerIngredients(normalized))
    throw new RangeError(
      "Add at least one burger ingredient. Sauces and sides alone do not make a burger.",
    );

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
