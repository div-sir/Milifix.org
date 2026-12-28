// Shared by the browser, the HTTP API, and the MCP integration.
import { formatMessage } from "./i18n/index.js";

const sauceLevels = ["None", "Light", "Regular", "Extra"];
export const sauceNames = { spread: "Spread", ketchup: "Ketchup", mustard: "Mustard" };
export const fryToppingNames = ["Cheese", "Grilled onion", "Spread"];
const fryTypes = {
  "No fries": [],
  "Regular fries": [],
  "Cheese fries": ["Cheese"],
  "Fries with grilled onions": ["Grilled onion"],
  "Fries with spread": ["Spread"],
  "Animal Style fries": fryToppingNames,
};
export const shakeRecipes = {
  "Vanilla Shake": ["Vanilla"],
  "Chocolate Shake": ["Chocolate"],
  "Strawberry Shake": ["Strawberry"],
  "Black and White Shake": ["Vanilla", "Chocolate"],
  "Strawberry and Vanilla Shake": ["Vanilla", "Strawberry"],
  "Chocolate and Strawberry Shake": ["Chocolate", "Strawberry"],
  "Neapolitan Shake": ["Vanilla", "Chocolate", "Strawberry"],
};
export const defaults = {
  bun: "Regular bun",
  toast: "Regular toast",
  meat: 2,
  cheese: 2,
  cook: "Regular",
  salt: "Regular salt",
  cold: false,
  onions: ["Raw whole onion"],
  rawOnionExplicit: false,
  veg: ["Lettuce", "Tomato"],
  vegSide: ["Lettuce", "Tomato"],
  tomatoVegSide: ["Lettuce", "Tomato"],
  spread: "Regular",
  ketchup: "None",
  mustard: "None",
  extra: [],
  fries: "No fries",
  frytoppings: [],
  frycook: "Regular",
  fryextra: [],
  drink: "No drink",
  size: "Regular",
  qty: 1,
  drinkQty: 1,
};
export const choices = {
  bun: ["Regular bun", "Protein Style", "Whole grilled onion wrap", "Tomato wrap", "No bun"],
  toast: ["Regular toast", "Light toast", "Extra toast", "No toast"],
  cook: ["Regular", "Mustard fried", "Well done meat"],
  salt: ["Regular salt", "No salt", "Extra salt"],
  onions: ["Raw whole onion", "Chopped raw onion", "Whole grilled onion", "Chopped grilled onion"],
  veg: ["Lettuce", "Tomato", "Pickles", "Chopped chilies"],
  vegSide: ["Lettuce", "Tomato"],
  tomatoVegSide: ["Lettuce", "Tomato"],
  spread: sauceLevels,
  ketchup: sauceLevels,
  mustard: sauceLevels,
  extra: [
    "Extra lettuce",
    "Extra tomato",
    "Extra pickles",
    "Side of spread",
    "Whole yellow chilies on the side",
  ],
  fries: [
    "No fries",
    "Regular fries",
    "Cheese fries",
    "Animal Style fries",
    "Fries with grilled onions",
    "Fries with spread",
  ],
  frytoppings: fryToppingNames,
  frycook: ["Regular", "Extra light", "Light", "Light well", "Well done", "Extra well done"],
  fryextra: [
    "Chopped chilies",
    "Extra cheese",
    "Extra grilled onions",
    "Extra spread",
    "No salt",
    "Side of lemon and pepper",
  ],
  drink: [
    "No drink",
    "Drink Cup",
    "Vanilla Shake",
    "Chocolate Shake",
    "Strawberry Shake",
    "Black and White Shake",
    "Strawberry and Vanilla Shake",
    "Chocolate and Strawberry Shake",
    "Neapolitan Shake",
    "Root Beer Float",
  ],
  size: ["Small", "Regular", "Large", "Extra large"],
};
export const fresh = () => JSON.parse(JSON.stringify(defaults));
const extraVegetables = {
  "Extra lettuce": "Lettuce",
  "Extra tomato": "Tomato",
  "Extra pickles": "Pickles",
};

function includeExtraVegetables(state) {
  const vegetables = state.extra.map((value) => extraVegetables[value]);
  if (vegetables.some((value) => value && !state.veg.includes(value))) {
    state.veg = choices.veg.filter(
      (value) => state.veg.includes(value) || vegetables.includes(value),
    );
  }
}

const extraFryToppings = {
  "Extra cheese": "Cheese",
  "Extra grilled onions": "Grilled onion",
  "Extra spread": "Spread",
};

function includeExtraFryToppings(state) {
  const toppings = state.fryextra.map((extra) => extraFryToppings[extra]);
  state.frytoppings = fryToppingNames.filter(
    (topping) => state.frytoppings.includes(topping) || toppings.includes(topping),
  );
  state.fries = friesSelection(state.frytoppings);
}

export function setFryToppings(state, toppings) {
  state.frytoppings = toppings;
  state.fries = friesSelection(toppings);
  state.fryextra = state.fryextra.filter(
    (extra) => !extraFryToppings[extra] || toppings.includes(extraFryToppings[extra]),
  );
}

export function setCheckedChoice(state, key, value, checked) {
  state[key] = choices[key].filter((choice) =>
    choice === value ? checked : state[key].includes(choice),
  );
  if (key === "extra" && checked) includeExtraVegetables(state);
  if (key === "fryextra" && checked && state.fries !== "No fries") includeExtraFryToppings(state);
  if (key === "veg" && !checked)
    state.extra = state.extra.filter((extra) => extraVegetables[extra] !== value);
}
export function keepLettuceWrap(state) {
  if (state.bun === "Protein Style" && !state.veg.includes("Lettuce"))
    setCheckedChoice(state, "veg", "Lettuce", true);
}

const legacyDrinks = [
  "Coke",
  "Diet Coke",
  "7-Up",
  "Dr Pepper",
  "Root Beer",
  "Lemonade",
  "Pink Lemonade",
  "Iced Tea",
  "Lemon-Up",
  "Arnold Palmer",
];
const legacySauces = [
  "Regular spread",
  "Extra spread",
  "Light spread",
  "Mustard instead of spread",
  "Ketchup instead of spread",
  "Ketchup and mustard instead of spread",
  "Spread on both buns",
  "No spread",
];

export const publicRecipeAliases = {
  patties: "meat",
  fryToppings: "frytoppings",
  fryCook: "frycook",
  fryExtra: "fryextra",
  burgerQuantity: "qty",
  drinkQuantity: "drinkQty",
  vegetablesOnSide: "vegSide",
};
const privateRecipeFields = new Set(["rawOnionExplicit", "vegSide", "tomatoVegSide"]);
const publicNames = Object.fromEntries(
  Object.entries(publicRecipeAliases).map(([key, value]) => [value, key]),
);

export function publicRecipe(state) {
  const recipe = Object.fromEntries(
    Object.entries(state)
      .filter(([key]) => !privateRecipeFields.has(key))
      .map(([key, value]) => [publicNames[key] ?? key, value]),
  );
  if (wrapServesVegetablesOnSide(state)) recipe.vegetablesOnSide = state[sideVegetableKey(state)];
  return recipe;
}

export function fromPublicRecipe(recipe) {
  return Object.fromEntries(
    Object.entries(recipe).map(([key, value]) => [
      key === "vegetablesOnSide" ? sideVegetableKey(recipe) : (publicRecipeAliases[key] ?? key),
      value,
    ]),
  );
}

export function sharedPublicRecipe(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const keys = new Set(Object.keys(publicRecipe(defaults)).concat("vegetablesOnSide"));
  if (Object.keys(input).some((key) => !keys.has(key))) return null;
  const recipe = fromPublicRecipe(input);
  if (recipe.onions?.includes?.("Raw whole onion")) recipe.rawOnionExplicit = true;
  return sharedRecipe(recipe);
}

export function sharedRecipe(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  for (const [key, value] of Object.entries(input)) {
    if (key === "sauce" && legacySauces.includes(value)) continue;
    if (!Object.hasOwn(defaults, key)) return null;
    if ((key === "ketchup" || key === "mustard") && typeof value === "boolean") continue;
    if (key === "drink" && legacyDrinks.includes(value)) continue;
    if (choices[key]) {
      const valid = Array.isArray(defaults[key])
        ? Array.isArray(value) && value.every((item) => choices[key].includes(item))
        : choices[key].includes(value);
      if (!valid) return null;
    } else if (typeof defaults[key] === "boolean") {
      if (typeof value !== "boolean") return null;
    } else {
      const quantity = key === "qty" || key === "drinkQty";
      if (!Number.isInteger(value) || value < (quantity ? 1 : 0) || value > (quantity ? 10 : 4))
        return null;
    }
  }
  if (input.bun === "Protein Style" && input.veg && !input.veg.includes("Lettuce")) return null;
  return validate(input);
}
function migrateRecipe(x) {
  if (!x || typeof x !== "object") return x;
  const v = { ...x };
  if (!("spread" in v) && typeof v.sauce === "string") {
    const old = v.sauce;
    v.spread =
      old === "Light spread"
        ? "Light"
        : old === "Extra spread" || old === "Spread on both buns"
          ? "Extra"
          : old === "No spread" || old.includes("instead of spread")
            ? "None"
            : "Regular";
    v.ketchup = old.startsWith("Ketchup");
    v.mustard = old.startsWith("Mustard") || old.startsWith("Ketchup and mustard");
  }
  delete v.sauce;
  for (const key of ["ketchup", "mustard"]) {
    if (typeof v[key] === "boolean") v[key] = v[key] ? "Regular" : "None";
  }
  if (!Array.isArray(v.frytoppings)) v.frytoppings = fryTypes[v.fries] || [];
  return v;
}
export function validate(x) {
  x = migrateRecipe(x);
  const v = fresh();
  if (!x || typeof x !== "object") return v;
  for (const k of Object.keys(v)) {
    if (choices[k]) {
      if (Array.isArray(v[k])) {
        if (Array.isArray(x[k])) v[k] = choices[k].filter((y) => x[k].includes(y));
      } else if (choices[k].includes(x[k])) v[k] = x[k];
      else if (k === "drink" && legacyDrinks.includes(x[k])) v[k] = "Drink Cup";
    } else if (typeof v[k] === "boolean") v[k] = x[k] === true;
    else if (
      Number.isInteger(x[k]) &&
      x[k] >= (["qty", "drinkQty"].includes(k) ? 1 : 0) &&
      x[k] <= (["qty", "drinkQty"].includes(k) ? 10 : 4)
    )
      v[k] = x[k];
  }
  if (v.size === "Small" && v.drink !== "Drink Cup") v.size = defaults.size;
  includeExtraVegetables(v);
  keepLettuceWrap(v);
  if (v.fries !== "No fries") includeExtraFryToppings(v);
  return v;
}

const ingredientNames = {
  "Extra cheese": "Extra American cheese",
  "Extra grilled onions": "Extra chopped grilled onions",
  "Cold cheese *": "Cold cheese",
};
export const ingredientName = (value) => ingredientNames[value] || value;

export function friesName(toppings) {
  if (toppings.length === 2) return "Custom fries";
  return Object.keys(fryTypes).find(
    (name) =>
      name !== "No fries" &&
      fryTypes[name].length === toppings.length &&
      fryTypes[name].every((item) => toppings.includes(item)),
  );
}
export function friesSelection(toppings) {
  const name = friesName(toppings);
  return name === "Custom fries" ? "Regular fries" : name;
}

export function baseName(state) {
  const s = state;
  if (s.meat === 0) return s.cheese ? "Grilled Cheese" : "Veggie Burger";
  if (s.meat === 2 && s.cheese === 2) return "Double-Double";
  if (s.meat === 1 && s.cheese === 0) return "Hamburger";
  if (s.meat === 1 && s.cheese === 1) return "Cheeseburger";
  if (s.meat === 2 && !s.cheese) return "Double Meat";
  if (s.meat === 3 && s.cheese === 3) return "3-by-3";
  if (s.meat === 4 && s.cheese === 4) return "4-by-4";
  return ratioText("en", s);
}
export function bareDutchman(state) {
  const s = state;
  return (
    s.meat === 2 &&
    s.cheese === 2 &&
    !s.onions.length &&
    !s.veg.length &&
    s.spread === "None" &&
    s.ketchup === "None" &&
    s.mustard === "None"
  );
}
export const onionWrapped = (state) => state.bun === "Whole grilled onion wrap";
export const flyingWrap = (state) => onionWrapped(state) && state.meat > 0 && state.cheese > 0;

export const wrapServesVegetablesOnSide = (state) =>
  onionWrapped(state) || state.bun === "Tomato wrap";
export const sideVegetableKey = (state) =>
  state.bun === "Tomato wrap" ? "tomatoVegSide" : "vegSide";
export const servedOnSide = (value, state) =>
  wrapServesVegetablesOnSide(state) && state[sideVegetableKey(state)].includes(value);
export const hasBurgerIngredients = (state) =>
  state.bun !== "No bun" ||
  state.meat > 0 ||
  state.cheese > 0 ||
  state.onions.length > 0 ||
  state.veg.length > 0;
export const animalStyle = (state) =>
  state.meat > 0 &&
  state.cook === "Mustard fried" &&
  state.spread === "Extra" &&
  state.onions.includes("Chopped grilled onion") &&
  state.veg.includes("Pickles");

export function applyAnimalStyle(state) {
  return {
    ...state,
    cook: "Mustard fried",
    spread: "Extra",
    onions: choices.onions.filter(
      (value) =>
        value === "Chopped grilled onion" ||
        (state.onions.includes(value) && (value !== "Raw whole onion" || state.rawOnionExplicit)),
    ),
    veg: choices.veg.filter((value) => value === "Pickles" || state.veg.includes(value)),
  };
}

export const effectiveOnions = (state) =>
  animalStyle(state) && !state.rawOnionExplicit
    ? state.onions.filter((value) => value !== "Raw whole onion")
    : state.onions;
function burgerBaseName(state) {
  const s = state;
  const n = baseName(state);
  switch (s.bun) {
    case "Protein Style":
      return n + ", Protein Style";
    case "Tomato wrap":
      return n + ", Tomato Wrap";
    case "Whole grilled onion wrap":
      return flyingWrap(state) ? "Onion Wrapped Flying Dutchman" : n + ", Whole Grilled Onion Wrap";
    case "No bun":
      return bareDutchman(state) ? "Flying Dutchman" : n + ", No Bun";
    default:
      return n;
  }
}
export function name(state) {
  return burgerBaseName(state) + (animalStyle(state) ? ", Animal Style" : "");
}

export function ratioText(language, state) {
  return formatMessage(language, state.meat === 1 ? "onePattyRatio" : "multiplePattyRatio", {
    patties: state.meat,
    cheese: state.cheese,
  });
}

export function sides(state) {
  const s = state;
  const items = [];
  if (s.fries !== "No fries") {
    const name = friesName(s.frytoppings);
    const order =
      name === "Custom fries"
        ? "Fries with " +
          s.frytoppings
            .map((topping) =>
              topping === "Grilled onion" ? "chopped grilled onions" : topping.toLowerCase(),
            )
            .join(" and ")
        : name.replace("with grilled onions", "with chopped grilled onions");
    const extras = s.fryextra.map(ingredientName);
    items.push(
      "1 × " + [order, ...(s.frycook === "Regular" ? [] : [s.frycook]), ...extras].join(", "),
    );
  }
  if (s.drink !== "No drink") items.push(s.drinkQty + " × " + s.size + " " + s.drink);
  return items;
}
export function ticket(state) {
  return [
    state.qty + " × " + name(state),
    ...staffMods(state).map((v) => "  • " + ingredientName(v)),
    ...sides(state),
  ].join("\n");
}
export function mods(state) {
  const s = state;
  const animal = animalStyle(state),
    onions = effectiveOnions(state);
  const notes = [];
  if (flyingWrap(state) && (s.meat !== 2 || s.cheese !== 2)) notes.push(ratioText("en", state));
  if (s.bun === "Regular bun" && s.toast !== "Regular toast") notes.push(s.toast);
  if (s.meat && s.cook !== "Regular" && !animal) notes.push(s.cook);
  if (s.meat && s.salt !== "Regular salt") notes.push(s.salt);
  if (s.cheese && s.cold) notes.push("Cold cheese");
  if (onions.length)
    notes.push(...onions.filter((value) => !animal || value !== "Chopped grilled onion"));
  else if (!onionWrapped(state)) notes.push("No onion");
  for (const value of defaults.veg) {
    if (!s.veg.includes(value)) notes.push("No " + value.toLowerCase());
    else if (servedOnSide(value, state)) notes.push(value + " on the side");
  }
  const extraPickles = s.extra.includes("Extra pickles");
  notes.push(
    ...s.veg.filter(
      (value) =>
        !defaults.veg.includes(value) && (value !== "Pickles" || (!animal && !extraPickles)),
    ),
  );
  if (s.spread !== defaults.spread && !animal)
    notes.push(s.spread === "None" ? "No spread" : s.spread + " spread");
  for (const key of ["ketchup", "mustard"]) {
    if (s[key] === "Regular") notes.push("Add " + key);
    else if (s[key] !== "None") notes.push(s[key] + " " + key);
  }
  return notes.concat(
    s.extra.map((value) => {
      const vegetable = extraVegetables[value];
      return vegetable && servedOnSide(vegetable, state) ? value + " on the side" : value;
    }),
  );
}

export function staffMods(state) {
  const impliedDutchmanNotes = ["No onion", "No lettuce", "No tomato", "No spread"];
  const notes = mods(state);
  if (state.bun === "No bun" && bareDutchman(state))
    return notes.filter((value) => !impliedDutchmanNotes.includes(value));
  if (!wrapServesVegetablesOnSide(state)) return notes;
  const vegetableNotes = new Set(
    defaults.veg.flatMap((value) => [value + " on the side", "No " + value.toLowerCase()]),
  );
  return notes
    .filter((value) => !vegetableNotes.has(value))
    .concat(
      defaults.veg
        .filter((value) => state.veg.includes(value) && !servedOnSide(value, state))
        .map((value) => value + " in the burger"),
    );
}

const calorieLevels = { None: 0, Light: 0.5, Regular: 1, Extra: 1.5 };
export function estimateCalories(s) {
  // Official menu totals anchor this estimate. Custom portions are approximate.
  const veg = { Lettuce: 3, Tomato: 7, Pickles: 4, "Chopped chilies": 4 };
  const extras = {
    "Extra lettuce": 3,
    "Extra tomato": 7,
    "Extra pickles": 4,
    "Side of spread": 80,
    "Whole yellow chilies on the side": 5,
  };
  const fryExtras = {
    "Chopped chilies": 4,
    "Extra cheese": 70,
    "Extra grilled onions": 12,
    "Extra spread": 80,
    "No salt": 0,
    "Side of lemon and pepper": 3,
  };
  const bun = {
    "Regular bun": 155,
    "Protein Style": 5,
    "Whole grilled onion wrap": 22,
    "Tomato wrap": 14,
    "No bun": 0,
  };
  const sum = (values, amounts) => values.reduce((total, value) => total + amounts[value], 0);
  const burger =
    s.qty *
    (s.meat * 110 +
      s.cheese * 70 +
      bun[s.bun] +
      effectiveOnions(s).reduce((total, onion) => total + (onion.includes("grilled") ? 12 : 5), 0) +
      sum(s.veg, veg) +
      sum(s.extra, extras) +
      80 * calorieLevels[s.spread] +
      15 * calorieLevels[s.ketchup] +
      5 * calorieLevels[s.mustard]);
  const fries =
    s.fries === "No fries"
      ? 0
      : 360 +
        sum(s.frytoppings, { Cheese: 70, "Grilled onion": 12, Spread: 80 }) +
        sum(s.fryextra, fryExtras);
  const flavors = shakeRecipes[s.drink];
  const unknownDrink = s.drink !== "No drink" && (!flavors || s.size !== "Regular");
  const drink =
    flavors && !unknownDrink
      ? (s.drinkQty * sum(flavors, { Vanilla: 590, Chocolate: 610, Strawberry: 610 })) /
        flavors.length
      : 0;
  return { total: Math.round((burger + fries + drink) / 5) * 5, unknownDrink };
}
