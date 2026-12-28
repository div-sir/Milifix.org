/* global DOMMatrixReadOnly, URL, URLSearchParams, cancelAnimationFrame, clearTimeout, crypto, document, getComputedStyle, history, localStorage, location, matchMedia, navigator, performance, requestAnimationFrame, sessionStorage, setTimeout, window */
import { pendingOrderMessages } from "/burger-builder/i18n/pending-order.js?v=2";
import { formatMessage, labels, localizedPhrase, translate } from "/burger-builder/i18n/index.js";
import * as rules from "/burger-builder/recipe.js?v=8";
import { createOrderStore } from "/burger-builder/order-store.js?v=5";
import { mountGroupRoom } from "/burger-builder/group-room.js?v=2";
import { mountFeedback } from "/burger-builder/feedback.js";

const {
  sauceNames,
  fryToppingNames,
  shakeRecipes,
  defaults,
  choices,
  fresh,
  validate,
  ingredientName,
  friesName,
} = rules;
let draft = fresh(),
  cart = [];
const sideOptions = {
  fries: {
    fields: ["fries", "frytoppings", "frycook", "fryextra"],
    none: "No fries",
    button: "addFries",
    add: "addFries",
    quantity: "friesQuantity",
  },
  drink: {
    fields: ["drink", "size", "drinkQty"],
    none: "No drink",
    button: "addDrink",
    add: "addDrink",
    quantity: "drinkQuantityLabel",
  },
};
const entryRecipe = (entry) => (entry.side ? entry.sideRecipe : entry.recipe);
const quantityField = (kind) => (kind === "drink" ? "drinkQty" : "qty");
const sideFields = (kind, state) =>
  Object.fromEntries(sideOptions[kind].fields.map((key) => [key, state[key]]));
const allSideFields = (state) => ({ ...sideFields("fries", state), ...sideFields("drink", state) });
function selectedRecipe(kind) {
  if (!kind) {
    const saved = editingEntry && !editingEntry.side ? entryRecipe(editingEntry) : defaults;
    return validate({ ...draft, ...allSideFields(saved) });
  }
  return validate({
    ...sideFields(kind, draft),
    qty: kind === "fries" && editingEntry?.side === kind ? entryRecipe(editingEntry).qty : 1,
  });
}
const baseName = (state = draft) => rules.baseName(state);
const bareDutchman = (state = draft) => rules.bareDutchman(state);
const flyingWrap = (state = draft) => rules.flyingWrap(state);
const wrapServesVegetablesOnSide = (state = draft) => rules.wrapServesVegetablesOnSide(state);
const sideVegetableKey = (state = draft) => rules.sideVegetableKey(state);
const animalStyle = (state = draft) => rules.animalStyle(state);
const effectiveOnions = (state = draft) => rules.effectiveOnions(state);
const name = (state = draft) => rules.name(state);
const sides = (state = draft) => rules.sides(state);
const mods = (state = draft) => rules.mods(state);
const staffMods = (state = draft) => rules.staffMods(state);
const estimateCalories = (state = draft) => rules.estimateCalories(state);
const servedOnSide = (value, state = draft) => rules.servedOnSide(value, state);
const ratioText = (language, state = draft) => rules.ratioText(language, state);
const $ = (id) => document.getElementById(id);
const mobileDock = matchMedia(
  "(max-width: 760px), (orientation: landscape) and (max-height: 520px) and (max-width: 1000px)",
);
function loadCartItem(item, index) {
  const id = "migrated-" + index;
  if (typeof item === "string" && item.trim()) return { id, legacy: item.slice(0, 2000) };
  if (typeof item?.legacy === "string" && item.legacy.trim())
    return { id, legacy: item.legacy.slice(0, 2000) };
  if (item?.recipe && typeof item.recipe === "object") return { id, recipe: validate(item.recipe) };
  return null;
}
function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
const previousStorage = readLocal("milifix-burger-v2") ?? readLocal("milifix-burger-v1");
const draftKey = "milifix-burger-last-draft";
const restoredDraft = history.state?.burgerDraft ??
  readLocal(draftKey) ?? { state: previousStorage?.state };
draft = validate(restoredDraft.state);
let renderGroupRoom;
let ticketShown = false;
let orderReady = false,
  lastDraft = "";
function save() {
  if (!orderReady) return;
  const snapshot = {
    state: draft,
    editing: editingEntry
      ? {
          id: editingEntry.id,
          side: editingEntry.side,
          recipe: entryRecipe(editingEntry),
          before: beforeEdit,
        }
      : null,
  };
  const serialized = JSON.stringify(snapshot);
  if (serialized === lastDraft) return;
  lastDraft = serialized;
  try {
    history.replaceState({ ...history.state, burgerDraft: JSON.parse(serialized) }, "");
  } catch {}
  try {
    localStorage.setItem(draftKey, serialized);
  } catch {}
}
const paths = {
  receipt: '<path d="M5 4h14v16l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h6"/>',
  burger:
    '<path d="M4 15h16a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4"/><path d="M12 4c3.783 0 6.953 2.133 7.786 5h-15.572c.833 -2.867 4.003 -5 7.786 -5"/><path d="M5 12h14"/>',
  meat: '<path d="M13.62 8.382l1.966 -1.967a2 2 0 1 1 3.414 -1.415a2 2 0 1 1 -1.413 3.414l-1.82 1.821"/><path d="M5.904 18.596c2.733 2.734 5.9 4 7.07 2.829c1.172 -1.172 -.094 -4.338 -2.828 -7.071c-2.733 -2.734 -5.9 -4 -7.07 -2.829c-1.172 1.172 .094 4.338 2.828 7.071"/><path d="M7.5 16l1 1"/><path d="M12.975 21.425c3.905 -3.906 4.855 -9.288 2.121 -12.021c-2.733 -2.734 -8.115 -1.784 -12.02 2.121"/>',
  cheese:
    '<path d="M4.519 20.008l16.481 -.008v-3.5a2 2 0 1 1 0 -4v-3.5h-16.722"/><path d="M21 9l-9.385 -4.992c-2.512 .12 -4.758 1.42 -6.327 3.425c-1.423 1.82 -2.288 4.221 -2.288 6.854c0 2.117 .56 4.085 1.519 5.721"/><path d="M15 13v.01M8 13v.01M11 16v.01"/>',
  flame:
    '<path d="M12 10.941c2.333 -3.308 .167 -7.823 -1 -8.941c0 3.395 -2.235 5.299 -3.667 6.706c-1.43 1.408 -2.333 3.294 -2.333 5.588c0 3.704 3.134 6.706 7 6.706c3.866 0 7 -3.002 7 -6.706c0 -1.712 -1.232 -4.403 -2.333 -5.588c-2.084 3.353 -3.257 3.353 -4.667 2.235"/>',
  leaf: '<path d="M5 21c.5 -4.5 2.5 -8 7 -10"/><path d="M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3l.014 0"/>',
  cup: '<path d="M5 11h14v-3h-14l0 3M17.5 11l-1.5 10h-8l-1.5 -10M6 8v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1M15 5v-2"/>',
  copy: '<path d="M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666"/><path d="M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1"/>',
  maximize:
    '<path d="M4 8v-2a2 2 0 0 1 2 -2h2M4 16v2a2 2 0 0 0 2 2h2M16 4h2a2 2 0 0 1 2 2v2M16 20h2a2 2 0 0 0 2 -2v-2"/>',
  whole:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="3"/>',
  chopped:
    '<rect x="3" y="3" width="5" height="5" rx="1"/><rect x="11" y="4" width="5" height="5" rx="1"/><rect x="17" y="11" width="5" height="5" rx="1"/><rect x="4" y="12" width="6" height="5" rx="1"/><rect x="10" y="17" width="5" height="5" rx="1"/>',
  sauce: '<path d="M9 3h6v4l3 4v10H6V11l3 -4zM6 14h12M9 7h6"/>',
  fries: '<path d="M5 10h14l-2 11H7zM7 10V3h3v7M12 10V2h3v8M17 10V5h3v5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  pepper: '<path d="M16 4c-1 5 5 5 3 10S9 22 3 18c5 0 7 -3 7 -7s5 -6 6 -7z"/>',
  tomato: '<circle cx="12" cy="13" r="8"/><path d="m8 5 4 3 4 -3M12 8V2"/>',
  pickle:
    '<rect x="7" y="3" width="10" height="18" rx="5" transform="rotate(30 12 12)"/><path d="M10 8h.01M14 13h.01M10 16h.01"/>',
  salt: '<path d="M8 8h8l3 13H5zM9 8V4h6v4M10 3h.01M14 3h.01"/>',
  share:
    '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6 -3M9 14l6 3"/>',
  refresh: '<path d="M20 7a9 9 0 1 0 1 8M20 3v5h-5"/>',
  pencil: '<path d="m14 6 4 4M5 19l4-.8L20 7a2.8 2.8 0 0 0-4-4L5.8 14.2 5 19Z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1 -14M10 11v6M14 11v6"/>',
};
function icon(key, grilled = false) {
  const d = document.createElement("span");
  d.className = "ui-icon";
  d.setAttribute("aria-hidden", "true");
  d.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    (paths[key] || paths.plus) +
    "</svg>";
  if (grilled) d.classList.add("grilled-icon");
  return d;
}
function optionIcon(k, v) {
  const q = v.toLowerCase();
  if (q === "none" || q.startsWith("no ")) return icon("x");
  if (q.includes("onion"))
    return icon(q.includes("chopped") ? "chopped" : "whole", q.includes("grilled"));
  if (q.includes("tomato")) return icon("tomato");
  if (q.includes("lettuce") || q.includes("protein")) return icon("leaf");
  if (q.includes("pickle")) return icon("pickle");
  if (q.includes("chili") || q.includes("chilies")) return icon("pepper");
  if (q.includes("cheese")) return icon("cheese");
  if (q.includes("salt")) return icon("salt");
  return icon(
    {
      bun: "burger",
      toast: "flame",
      cook: "flame",
      spread: "sauce",
      fries: "fries",
      frycook: "flame",
      drink: "cup",
      size: "cup",
      extra: "plus",
      fryextra: "plus",
    }[k] || "plus",
  );
}
function systemLanguage() {
  const code = (navigator.languages?.[0] || navigator.language || "en").toLowerCase();
  return code.startsWith("zh") ? "zh" : code.startsWith("ja") ? "ja" : "en";
}
let languageMode = "system";
try {
  languageMode = localStorage.getItem("milifix-burger-language-v2") || "system";
} catch {}
if (!["system", "en", "zh", "ja"].includes(languageMode)) languageMode = "system";
let lang = languageMode === "system" ? systemLanguage() : languageMode;
const localized = [];
const message = (key) => translate(lang, key);
const phrase = (key, values, language = lang) => formatMessage(language, key, values);
const ingredientTranslation = (value) => localizedPhrase("ingredient", value);
const burgerTranslation = (value) => localizedPhrase("burger", value);
function tr(en, zh, ja) {
  return lang === "zh" ? zh : lang === "ja" ? ja : en;
}
function bindText(node, fn) {
  localized.push(() => {
    node.textContent = fn();
  });
  node.textContent = fn();
}
function bindWithIcon(node, key, fn) {
  localized.push(() => node.replaceChildren(icon(key), document.createTextNode(" " + fn())));
  localized[localized.length - 1]();
}
function field(title) {
  return Array.isArray(title) ? tr(...title) : title;
}
function applyLanguage() {
  document.documentElement.lang = message("en");
  $("language").value = languageMode;
  localized.forEach((fn) => fn());
  $("language").options[0].textContent = message("system");
  $("language").setAttribute("aria-label", message("language"));
  $("themeToggle").setAttribute("aria-label", message("darkMode"));
  if (typeof draft !== "undefined") render();
}

function optionCaption(v) {
  const wrap = el("span");
  wrap.className = "option-caption";
  const main = el("span", ingredientName(v)),
    sub = el("small");
  wrap.append(main, sub);
  const sync = () => {
    const t = ingredientTranslation(v);
    sub.hidden = lang === "en" || !t;
    sub.textContent = t ? t[lang === "ja" ? 1 : 0] : "";
  };
  localized.push(sync);
  sync();
  return wrap;
}
function el(tag, text) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  return e;
}
function section(parent, title) {
  const panel = el("section");
  panel.className = "module";
  const heading = el("h2");
  bindText(heading, () => field(title));
  panel.append(heading);
  $(parent).append(panel);
  return panel;
}
function select(parent, k, title) {
  if (["toast", "salt", "size"].includes(k)) {
    orderedOption(parent, k, title);
    return;
  }
  const l = el("label");
  bindText(l, () => field(title));
  const e = el("select");
  e.id = k;
  e.hidden = true;
  e.setAttribute("aria-hidden", "true");
  e.tabIndex = -1;
  const group = el("div");
  group.className = "select-group";
  group.setAttribute("role", "group");
  localized.push(() => group.setAttribute("aria-label", field(title)));
  for (const v of choices[k]) {
    const o = el("option", v);
    o.value = v;
    e.append(o);
    const b = el("button");
    b.type = "button";
    b.className = "option-btn";
    b.dataset.optionKey = k;
    b.dataset.optionValue = v;
    b.append(optionIcon(k, v), optionCaption(v, k));
    b.onclick = () => {
      draft[k] = v;
      if (k === "bun") rules.keepLettuceWrap(draft);
      changed();
    };
    group.append(b);
  }
  const fieldGroup = el("div");
  fieldGroup.dataset.optionGroup = k;
  fieldGroup.append(l, e, group);
  parent.append(fieldGroup);
}
function checks(parent, k) {
  const group = el("div");
  group.className = "check-options";
  for (const v of choices[k]) {
    const l = el("label"),
      e = el("input");
    e.type = "checkbox";
    e.dataset.key = k;
    e.value = v;
    e.addEventListener("change", () => {
      if (k === "onions" && v === "Raw whole onion") draft.rawOnionExplicit = e.checked;
      rules.setCheckedChoice(draft, k, v, e.checked);
      changed();
    });
    l.className = "choice";
    l.append(
      e,
      optionIcon(
        k,
        k === "fryextra" && v === "Extra grilled onions" ? "Chopped grilled onions" : v,
      ),
      optionCaption(v),
    );
    group.append(l);
  }
  parent.append(group);
}
const sideRenders = [];
let menuReady = false;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const interfaceAnimations = new WeakMap();

function animateInterface(node, frames, duration = 190, easing = "cubic-bezier(.22,.78,.24,1)") {
  if (!menuReady || reducedMotion.matches || !node.animate || node.closest("[hidden]")) return;
  interfaceAnimations.get(node)?.cancel();
  const animation = node.animate(frames, {
    duration,
    easing,
  });
  interfaceAnimations.set(node, animation);
}

function revealOption(node) {
  animateInterface(node, [
    { opacity: 0.35, transform: "translateY(6px) scale(.99)" },
    { opacity: 1, transform: "none" },
  ]);
}

function showOption(node, show) {
  if (node.hidden === !show) return;
  node.hidden = !show;
  if (show) revealOption(node);
  else interfaceAnimations.get(node)?.cancel();
}

function setAnimatedText(node, value) {
  if (node.textContent === value) return;
  node.textContent = value;
  if (value) revealOption(node);
}
function foodStrip(parent, title, show = () => true) {
  const fieldset = el("fieldset"),
    tiles = el("div");
  fieldset.className = "food-strip";
  fieldset.dataset.sideGroup = title[0];
  tiles.className = "food-tiles";
  const legend = el("legend");
  bindText(legend, () => tr(...title));
  sideRenders.push(() => showOption(fieldset, show()));
  fieldset.append(legend, tiles);
  parent.append(fieldset);
  return tiles;
}
function foodTile(strip, labels, art, selected, choose) {
  const button = el("button"),
    caption = el("span");
  button.type = "button";
  button.className = "food-tile";
  bindText(caption, () => tr(...labels));
  if (art) button.append(art);
  button.append(caption);
  button.onclick = () => {
    choose();
    changed();
  };
  sideRenders.push(() => button.setAttribute("aria-pressed", String(selected())));
  strip.append(button);
  return button;
}
function checkedFoodTile(strip, title, selected, choose) {
  const button = foodTile(strip, title, null, selected, choose);
  const mark = icon("check");
  mark.className = "tile-check";
  button.classList.add("check-tile");
  button.prepend(mark);
  return button;
}

function createToppingMerge(group, target) {
  const sources = Array.from(group.children).filter((tile) => tile !== target);
  const layer = el("span");
  layer.className = "topping-merge";
  layer.setAttribute("aria-hidden", "true");
  const tokens = ["cheese", "chopped", "sauce"].map((key) => {
    const token = el("span");
    token.className = "topping-merge-token";
    token.append(icon(key));
    layer.append(token);
    return token;
  });
  group.append(layer);

  return function mergeToppings(active) {
    group.classList.toggle("animal-style-merged", active);
    for (const node of [target, ...tokens]) interfaceAnimations.get(node)?.cancel();
    if (!active || !menuReady || reducedMotion.matches) return;

    const bounds = layer.getBoundingClientRect();
    const destination = target.getBoundingClientRect();
    tokens.forEach((token, index) => {
      const start = sources[index].getBoundingClientRect();
      const center = (box) =>
        "translate(" +
        (box.left + box.width / 2 - bounds.left - token.offsetWidth / 2) +
        "px," +
        (box.top + box.height / 2 - bounds.top - token.offsetHeight / 2) +
        "px)";
      animateInterface(
        token,
        [
          { opacity: 0, transform: center(start) + " scale(.65)" },
          { opacity: 1, transform: center(start) + " scale(1)", offset: 0.19 },
          { opacity: 1, transform: center(destination) + " scale(.62)", offset: 0.83 },
          { opacity: 0, transform: center(destination) + " scale(.3)" },
        ],
        430 + index * 30,
      );
    });
    const clear = "inset 0 0 0 0 transparent";
    animateInterface(
      target,
      [
        { boxShadow: clear },
        { boxShadow: clear, offset: 0.58 },
        { boxShadow: "inset 0 0 0 3px currentColor", offset: 0.78 },
        { boxShadow: clear },
      ],
      620,
    );
  };
}

function sideRecipeSummary(parent, currentResult, mergeToppings) {
  const summary = el("p");
  const sweep = el("span");
  const mark = icon("check");
  const label = el("span");
  sweep.className = "combination-sweep";
  sweep.setAttribute("aria-hidden", "true");
  summary.className = "side-recipe-summary";
  summary.hidden = true;
  summary.setAttribute("role", "status");
  summary.setAttribute("aria-atomic", "true");
  summary.append(sweep, mark, label);
  parent.append(summary);

  let previousSpecial;
  function update() {
    const result = currentResult();
    const special = result?.special;
    const animal = special === animalFriesName;
    summary.hidden = !result;
    summary.classList.toggle("named-combination", Boolean(special));
    summary.classList.toggle("animal-combination", animal);
    mark.hidden = !special;
    const caption = result?.caption ?? "";
    if (label.textContent !== caption) label.textContent = caption;
    if (special === previousSpecial) return;

    previousSpecial = special;
    interfaceAnimations.get(sweep)?.cancel();
    mergeToppings?.(animal);
    if (special && !animal) {
      animateInterface(
        sweep,
        [
          { opacity: 0, transform: "translateX(-105%) skewX(-15deg)" },
          { opacity: 0.54, transform: "translateX(0) skewX(-15deg)", offset: 0.5 },
          { opacity: 0, transform: "translateX(105%) skewX(-15deg)" },
        ],
        620,
        "cubic-bezier(.38,0,.62,1)",
      );
    }
  }
  localized.push(update);
  sideRenders.push(update);
}

function fryGraphic(index) {
  const shades = ["#ffe9a0", "#ffdc7d", "#ffc557", "#efa13b", "#cc752d", "#9f4928"];
  const color = shades[index];
  const art = el("span");
  art.setAttribute("aria-hidden", "true");
  art.innerHTML =
    '<svg class="fry-motion" viewBox="0 0 30 30" style="--fry-rate:' +
    (1100 - index * 95) +
    'ms"><path class="steam" d="M10 8q-2-2 0-4m5 3q-2-2 0-4m5 5q-2-2 0-4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="m8 12 4-1 2 13-4 1zm6-2h4v15h-4zm6 2 4 1-3 12-4-1z" fill="' +
    color +
    '" stroke="#8a5127" stroke-width=".7"/><path d="M6 18h18l-2 10H8z" fill="#d8553e"/><path d="M12 22h6" stroke="#fff4ce" stroke-width="1.5"/></svg>';
  return art;
}
function shakeGraphic(color) {
  const art = el("span");
  art.className = "ui-icon";
  art.setAttribute("aria-hidden", "true");
  art.innerHTML =
    '<svg viewBox="0 0 30 30"><path d="m18 10 3-7h4" fill="none" stroke="#d8553e" stroke-width="2" stroke-linecap="round"/><path d="M7 11h16l-2 15H9z" fill="' +
    color +
    '" stroke="currentColor" stroke-width="1.2"/><path d="M6 10h18v4H6z" fill="#fff4dc" stroke="currentColor" stroke-width="1.2"/><path d="M12 19h6" stroke="#fff4dc" stroke-width="1.5" stroke-linecap="round"/></svg>';
  return art;
}
const animalFriesName = "Animal Style fries";

function setupFries(parent) {
  const hasFries = () => draft.fries !== "No fries";
  const isAnimal = () => friesName(draft.frytoppings) === animalFriesName;
  function setToppings(selected) {
    rules.setFryToppings(draft, selected);
  }
  const type = foodStrip(parent, labels("fries"));
  type.parentElement.classList.add("section-label");
  foodTile(
    type,
    labels("noFries"),
    icon("x"),
    () => !hasFries(),
    () => {
      draft.fries = "No fries";
    },
  );
  foodTile(type, labels("fries"), fryGraphic(2), hasFries, () => {
    draft.fries = rules.friesSelection(draft.frytoppings);
  });
  const toppings = foodStrip(parent, labels("toppings"), hasFries);
  toppings.classList.add("fries-topping-tiles");
  for (const [name, title] of [
    ["Cheese", labels("cheeseTopping")],
    ["Grilled onion", labels("grilledOnionTopping")],
    ["Spread", labels("spreadSauce")],
  ]) {
    checkedFoodTile(
      toppings,
      title,
      () => draft.frytoppings.includes(name),
      () => {
        setToppings(
          fryToppingNames.filter((item) =>
            item === name ? !draft.frytoppings.includes(item) : draft.frytoppings.includes(item),
          ),
        );
      },
    );
  }
  const animalTile = checkedFoodTile(toppings, labels("animalFriesTile"), isAnimal, () => {
    setToppings(isAnimal() ? [] : [...fryToppingNames]);
  });
  animalTile.classList.add("animal-style-tile");
  sideRecipeSummary(
    parent,
    () => {
      if (hasFries() && isAnimal()) {
        return { special: animalFriesName, caption: message("animalFries") };
      }
    },
    createToppingMerge(toppings, animalTile),
  );
  const cooking = segmentControl(
    parent,
    "frycook",
    () => message("fryLevel"),
    ["Extra light", "Light", "Regular", "Light well", "Well done", "Extra well done"].map(
      (level) => [level, () => tr(level, ...ingredientTranslation(level))],
    ),
    fryGraphic,
  );
  sideRenders.push(() => showOption(cooking, hasFries()));
  const extras = el("div");
  sideRenders.push(() => showOption(extras, hasFries()));
  checks(extras, "fryextra");
  parent.append(extras);
}
const drinkSizes = {
  Small: labels("smallCup"),
  Regular: labels("regularCup"),
  Large: labels("largeCup"),
  "Extra large": labels("extraLargeCup"),
};
const lastShake = new WeakMap();
function setupDrinks(parent) {
  const types = foodStrip(parent, labels("drink"));
  types.parentElement.classList.add("section-label");
  function isShake() {
    return Object.hasOwn(shakeRecipes, draft.drink);
  }
  for (const [name, title, art] of [
    ["No drink", labels("noDrinkTile"), icon("x")],
    ["Drink Cup", labels("drinkCupTile"), icon("cup")],
    ["Shake", labels("shakeTile"), shakeGraphic("#e9c28c")],
    ["Root Beer Float", labels("rootBeerFloatTile"), shakeGraphic("#80523c")],
  ]) {
    foodTile(
      types,
      title,
      art,
      () => (name === "Shake" ? isShake() : draft.drink === name),
      () => {
        if (isShake()) lastShake.set(draft, draft.drink);
        draft.drink = name === "Shake" ? (lastShake.get(draft) ?? "Vanilla Shake") : name;
        if (draft.drink !== "Drink Cup" && draft.size === "Small") draft.size = defaults.size;
      },
    );
  }
  const flavors = foodStrip(parent, labels("shakeFlavors"), isShake);
  const flavorNote = el("p");
  flavorNote.className = "field-note";
  bindText(flavorNote, () => message("combineShakeFlavors"));
  flavors.before(flavorNote);
  for (const [flavor, title] of [
    ["Vanilla", labels("vanillaFlavor")],
    ["Chocolate", labels("chocolateFlavor")],
    ["Strawberry", labels("strawberryFlavor")],
  ]) {
    checkedFoodTile(
      flavors,
      title,
      () => shakeRecipes[draft.drink]?.includes(flavor) ?? false,
      () => {
        const active = new Set(shakeRecipes[draft.drink]);
        if (active.has(flavor)) active.delete(flavor);
        else active.add(flavor);
        const match = Object.keys(shakeRecipes).find(
          (name) =>
            shakeRecipes[name].length === active.size &&
            shakeRecipes[name].every((item) => active.has(item)),
        );
        if (match) {
          lastShake.set(draft, match);
          draft.drink = match;
        }
      },
    );
  }
  sideRecipeSummary(parent, () => {
    const name = draft.drink;
    if (name !== "Black and White Shake" && name !== "Neapolitan Shake") return;
    const caption =
      lang === "en" ? name : (ingredientTranslation(name)?.[lang === "ja" ? 1 : 0] ?? name);
    return { special: name, caption };
  });
  select(parent, "size", labels("size"));
}
function segmentControl(parent, key, title, items, art, isAvailable = () => true) {
  const fieldset = el("fieldset"),
    legend = el("legend"),
    track = el("div"),
    thumb = el("span");
  fieldset.className = "segments";
  track.className = "segment-track";
  thumb.className = "segment-thumb";
  track.append(thumb);
  bindText(legend, title);
  const inputs = items.map(([value, text], index) => {
    const label = el("label"),
      input = el("input"),
      caption = el("span");
    input.type = "radio";
    input.name = key;
    input.value = value;
    input.onchange = () => {
      draft[key] = value;
      changed();
    };
    bindText(caption, text);
    if (art) label.append(art(index));
    label.append(input, caption);
    track.append(label);
    return input;
  });
  const availableInputs = () => inputs.filter((input) => isAvailable(input.value));
  function sync() {
    const visible = availableInputs();
    for (const input of inputs) {
      const available = visible.includes(input);
      input.disabled = !available;
      input.parentElement.hidden = !available;
      input.checked = available && input.value === draft[key];
    }
    track.style.setProperty("--segments", visible.length);
    track.style.setProperty("--stop", visible.findIndex((input) => input.checked));
  }
  let drag = null;
  track.addEventListener("pointerdown", (event) => {
    if (key === "frycook" && mobileDock.matches) return;
    if (event.button === 0) drag = { id: event.pointerId, x: event.clientX, moved: false };
  });
  function stopAt(event) {
    const box = track.getBoundingClientRect();
    const count = availableInputs().length;
    return clamp(
      Math.floor(((event.clientX - box.left) / box.width) * count),
      0,
      count - 1,
    );
  }
  track.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moved && Math.abs(event.clientX - drag.x) < 7) return;
    if (!drag.moved) track.setPointerCapture(event.pointerId);
    drag.moved = true;
    track.dataset.dragging = "";
    track.style.setProperty("--stop", stopAt(event));
  });
  function end(event, commit) {
    if (drag?.id !== event.pointerId) return;
    const moved = drag.moved;
    drag = null;
    delete track.dataset.dragging;
    if (moved && commit) {
      const input = availableInputs()[stopAt(event)];
      input.focus({ preventScroll: true });
      draft[key] = input.value;
      changed();
    } else sync();
  }
  track.addEventListener("pointerup", (event) => end(event, true));
  track.addEventListener("pointercancel", (event) => end(event, false));
  track.addEventListener("pointerleave", (event) => {
    if (!drag?.moved) end(event, false);
  });
  sideRenders.push(sync);
  fieldset.append(legend, track);
  parent.append(fieldset);
  return fieldset;
}
function orderedOption(parent, key, title) {
  const order = {
    toast: [
      ["No toast", labels("noToastLevel")],
      ["Light toast", labels("lightToastLevel")],
      ["Regular toast", labels("regularLevel")],
      ["Extra toast", labels("extraToastLevel")],
    ],
    salt: [
      ["No salt", labels("noneLevel")],
      ["Regular salt", labels("regularLevel")],
      ["Extra salt", labels("extraLevel")],
    ],
    size: Object.entries(drinkSizes),
  };
  const group = segmentControl(
    parent,
    key,
    () => field(title),
    order[key].map(([value, names]) => [value, () => tr(...names)]),
    undefined,
    (value) => key !== "size" || value !== "Small" || draft.drink === "Drink Cup",
  );
  group.dataset.optionGroup = key;
  const proxy = el("select");
  proxy.id = key;
  proxy.hidden = true;
  choices[key].forEach((value) => proxy.append(el("option", value)));
  group.append(proxy);
}
function sauceRow(parent, key, title) {
  segmentControl(
    parent,
    key,
    () => message(title),
    [
      ["None", "noneLevel"],
      ["Light", "lightSauceLevel"],
      ["Regular", "regularLevel"],
      ["Extra", "extraLevel"],
    ].map(([value, label]) => [value, () => message(label)]),
  );
}
function setupVegSides(parent) {
  const wrap = el("div");
  for (const value of ["Lettuce", "Tomato"]) {
    const label = el("label"),
      input = el("input"),
      caption = el("span");
    input.type = "checkbox";
    input.dataset.key = "vegSide";
    input.value = value;
    label.className = "choice";
    bindText(caption, () =>
      value === "Lettuce" ? message("lettuceOnTheSide") : message("tomatoOnTheSide"),
    );
    input.onchange = () => {
      const key = sideVegetableKey();
      draft[key] = choices.vegSide.filter((item) =>
        item === value ? input.checked : draft[key].includes(item),
      );
      changed();
    };
    sideRenders.push(() => {
      input.dataset.key = sideVegetableKey();
      showOption(label, hasVegetable(value));
    });
    label.append(input, caption);
    wrap.append(label);
  }
  sideRenders.push(() =>
    showOption(wrap, wrapServesVegetablesOnSide() && choices.vegSide.some(hasVegetable)),
  );
  parent.append(wrap);
}
function step(parent, k, title, max, min = 0, showLabel = true) {
  if (showLabel) {
    const label = el("label");
    bindText(label, () => field(title));
    parent.append(label);
  }
  const d = el("div");
  d.className = "step";
  const a = el("button", "−"),
    b = el("button", "+"),
    o = el("output");
  o.id = k;
  localized.push(() => {
    const item = field(title);
    o.setAttribute("aria-label", item);
    a.setAttribute("aria-label", phrase("decreaseQuantity", { item }));
    b.setAttribute("aria-label", phrase("increaseQuantity", { item }));
  });
  a.onclick = () => {
    draft[k] = Math.max(min, draft[k] - 1);
    changed();
  };
  b.onclick = () => {
    draft[k] = Math.min(max, draft[k] + 1);
    changed();
  };
  a.dataset.countKey = k;
  a.dataset.countMin = String(min);
  b.dataset.countKey = k;
  b.dataset.countMax = String(max);
  d.append(a, o, b);
  parent.append(d);
}
let m = section("left", labels("bunToast"));
select(m, "bun", labels("bunOrWrap"));
select(m, "toast", labels("toast"));
m = section("left", labels("beefPatties"));
step(m, "meat", labels("patties"), 4, 0, false);
m = section("left", labels("cheese"));
step(m, "cheese", labels("cheese2"), 4, 0, false);
let l = el("label"),
  c = el("input");
c.type = "checkbox";
c.id = "cold";
c.onchange = () => {
  draft.cold = c.checked;
  changed();
};
l.className = "choice";
l.append(c, icon("cheese"), optionCaption("Cold cheese *"));
m.append(l);
m = section("left", labels("grill"));
setupAnimalStyle(m);
select(m, "cook", labels("cooking"));
select(m, "salt", labels("salt"));
m = section("right", labels("onions"));
checks(m, "onions");
const onionNotice = el("p");
onionNotice.className = "field-note";
onionNotice.setAttribute("role", "status");
bindText(onionNotice, () => message("multipleOnionStylesSelectedCheckThatYou"));
m.append(onionNotice);
sideRenders.push(() => {
  onionNotice.hidden = effectiveOnions().length < 2;
});
m = section("right", labels("vegetables"));
checks(m, "veg");
setupVegSides(m);
m = section("right", labels("sauces"));
sauceRow(m, "spread", "spreadSauce");
sauceRow(m, "ketchup", "ketchupSauce");
sauceRow(m, "mustard", "mustardSauce");
m = section("right", labels("extras"));
checks(m, "extra");
function setupSideActions(parent, kind) {
  const actions = el("div"),
    add = el("button"),
    cancel = el("button");
  actions.className = "side-actions";
  add.type = cancel.type = "button";
  add.id = sideOptions[kind].button;
  cancel.id = add.id + "Cancel";
  add.className = "primary";
  add.onclick = () => commitSelection(kind);
  cancel.onclick = cancelEditing;
  bindText(cancel, () => message("cancelEdit"));
  actions.append(add, cancel);
  parent.append(actions);
}
m = section("extras", labels("fries"));
setupFries(m);
setupSideActions(m, "fries");
m = section("extras", labels("drinks"));
setupDrinks(m);
const drinkAmount = el("div");
m.append(drinkAmount);
sideRenders.push(() => showOption(drinkAmount, draft.drink !== "No drink"));
step(drinkAmount, "drinkQty", labels("drinkQuantity"), 10, 1);
setupSideActions(m, "drink");
const orderQuantity = el("div");
$("qtySlot").append(orderQuantity);
step(orderQuantity, "qty", labels("burgerQuantity"), 10, 1);
const hasVegetable = (value) =>
  draft.veg.includes(value) || draft.extra.includes("Extra " + value.toLowerCase());
function setupAnimalStyle(parent) {
  const button = el("button");
  const snapshots = new WeakMap();
  button.id = "animalStylePreset";
  button.type = "button";
  bindWithIcon(button, "flame", () => message("animalStyle"));
  sideRenders.push(() => button.setAttribute("aria-pressed", String(animalStyle())));
  function setIngredient(key, value, include) {
    draft[key] = choices[key].filter((item) =>
      item === value ? include : draft[key].includes(item),
    );
  }
  button.onclick = () => {
    if (animalStyle()) {
      const before = snapshots.get(draft) ?? {
        cook: defaults.cook,
        spread: defaults.spread,
        grilled: false,
        pickles: false,
      };
      draft.cook = before.cook;
      draft.spread = before.spread;
      setIngredient("onions", "Chopped grilled onion", before.grilled);
      if (before.defaultRaw && !draft.rawOnionExplicit)
        setIngredient("onions", "Raw whole onion", true);
      setIngredient("veg", "Pickles", before.pickles);
      snapshots.delete(draft);
    } else {
      snapshots.set(draft, {
        cook: draft.cook,
        spread: draft.spread,
        grilled: draft.onions.includes("Chopped grilled onion"),
        defaultRaw: !draft.rawOnionExplicit && draft.onions.includes("Raw whole onion"),
        pickles: draft.veg.includes("Pickles"),
      });
      Object.assign(draft, rules.applyAnimalStyle(draft));
    }
    changed();
  };
  const hint = el("p");
  hint.id = "animalStyleHint";
  hint.className = "muted animal-style-hint";
  bindText(hint, () => message("mustardFriedPattiesExtraSpreadChoppedGrilled"));
  button.setAttribute("aria-describedby", hint.id);
  parent.append(button, hint);
}
const emptyBurgerName = () => message("emptyBurger");
function previewName(state = draft) {
  if (!rules.hasBurgerIngredients(state)) return emptyBurgerName();
  if (lang === "en") return name(state);
  const base = localizedBurgerName(state);
  return base + (animalStyle(state) ? message("animalStyle2") : "");
}
function localizedBurgerName(state) {
  const s = state;

  const base =
    burgerTranslation(baseName(state))?.[lang === "ja" ? 1 : 0] ??
    (baseName(state) === ratioText("en", state) ? ratioText(lang, state) : baseName(state));
  switch (s.bun) {
    case "Protein Style":
      return phrase("proteinBurger", { name: base });
    case "Tomato wrap":
      return phrase("tomatoWrapBurger", { name: base });
    case "Whole grilled onion wrap":
      return flyingWrap(state)
        ? message("flyingDutchman")
        : phrase("onionWrapBurger", { name: base });
    case "No bun":
      return bareDutchman(state)
        ? message("flyingDutchman2")
        : phrase("noBunBurger", { name: base });
    default:
      return base;
  }
}
let previewAngle = 28,
  previewPitch = 36;
const maxPreviewPitch = 60;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function setupPreviewControls() {
  const preview = $("expand");
  let drag = null,
    ignoreClick = false,
    frame = 0,
    pending = null;
  const canRotate = () => !$("orderDialog").open;
  function rotate(degrees, pitch) {
    pending = {
      degrees: clamp(degrees, -90, 90),
      pitch: clamp(pitch, -maxPreviewPitch, maxPreviewPitch),
    };
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        const next = pending;
        pending = null;
        if (!next || !canRotate()) return;
        previewAngle = next.degrees;
        previewPitch = next.pitch;
        paintPreviewCamera();
      });
  }
  preview.addEventListener("keydown", (event) => {
    if (!canRotate() || !event.key.startsWith("Arrow")) return;
    event.preventDefault();
    const step = 8;
    rotate(
      (pending?.degrees ?? previewAngle) +
        (event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0),
      (pending?.pitch ?? previewPitch) +
        (event.key === "ArrowUp" ? step : event.key === "ArrowDown" ? -step : 0),
    );
  });
  preview.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    ignoreClick = false;
    if (!canRotate()) return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      width: preview.clientWidth,
      height: preview.clientHeight,
    };
    preview.setPointerCapture(event.pointerId);
  });
  preview.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId || !canRotate()) return;
    const distance = event.clientX - drag.x;
    const rise = drag.y - event.clientY;
    if (!ignoreClick && Math.hypot(distance, rise) <= 8) return;
    ignoreClick = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    rotate(
      (pending?.degrees ?? previewAngle) + (distance * 180) / drag.width,
      (pending?.pitch ?? previewPitch) + (rise * 2 * maxPreviewPitch) / drag.height,
    );
  });
  function endDrag(event) {
    if (drag?.id === event.pointerId) drag = null;
  }
  preview.addEventListener("pointerup", endDrag);
  preview.addEventListener("pointercancel", endDrag);
  preview.addEventListener("lostpointercapture", endDrag);
  preview.addEventListener(
    "click",
    (event) => {
      if (!ignoreClick || event.detail === 0) return;
      event.stopImmediatePropagation();
      ignoreClick = false;
    },
    true,
  );
  preview.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight ArrowUp ArrowDown");
  preview.setAttribute("data-orbit", "");
}

const blockStyles = {
  bun: ["#f8bd65", "#de934a", "#ad5b31", 194],
  patty: ["#b77b59", "#a36545", "#885338", 186],
  cheese: ["#ffe16a", "#f3b638", "#c98620", 204],
  cold: ["#fff19b", "#ffd45b", "#cf952c", 204],
  lettuce: ["#a2da61", "#67ad47", "#3d7c3c", 206],
  tomato: ["#ff8667", "#e45745", "#a93831", 194],
  onion: ["#fff1e7", "#e1b8ce", "#ac7a9e", 182],
  grilled: ["#eabc76", "#ba804b", "#855439", 182],
  pickle: ["#a4bd5a", "#779b42", "#4b6f35", 172],
  chilies: ["#f4d867", "#d3a63b", "#976b28", 168],
  spread: ["#ffbb91", "#df8c68", "#a65b48", 174],
  ketchup: ["#f67860", "#d34837", "#932e29", 172],
  mustard: ["#f8d363", "#d4a32e", "#967321", 170],
};

const toastPalettes = {
  "No toast": [
    ["#fff2d0", "#f1cc95"],
    ["#f7d7a8", "#d29c66"],
    ["#e6bb89", "#ab754d"],
  ],
  "Light toast": [
    ["#ffe5a7", "#e9a952"],
    ["#f9c67b", "#cd8747"],
    ["#ecb16c", "#9e5d36"],
  ],
  "Regular toast": [
    ["#ffca6a", "#b96328"],
    ["#e9a24a", "#9e4d22"],
    ["#ca783b", "#793c21"],
  ],
  "Extra toast": [
    ["#dc9345", "#70351d"],
    ["#ba6a2c", "#602b17"],
    ["#a45227", "#482117"],
  ],
};
function updateToast(svg) {
  let ramps = svg.querySelector(":scope > .toast-ramp");
  if (!ramps) {
    const make = (tag) => document.createElementNS(svg.namespaceURI, tag);
    ramps = make("defs");
    ramps.setAttribute("class", "toast-ramp");
    for (let tone = 0; tone < 3; tone++) {
      const gradient = make("linearGradient");
      gradient.id = svg.id + "-toast-" + tone;
      gradient.setAttribute("x2", "30%");
      gradient.setAttribute("y2", "100%");
      for (const offset of ["0%", "100%"]) {
        const stop = make("stop");
        stop.setAttribute("offset", offset);
        gradient.append(stop);
      }
      ramps.append(gradient);
    }
    svg.prepend(ramps);
  }
  const palette = toastPalettes[draft.toast];
  Array.from(ramps.children).forEach((gradient, tone) => {
    palette[tone].forEach((color, index) => {
      gradient.children[index].style.stopColor = color;
    });
  });
  svg.querySelectorAll("[data-toast-face]").forEach((face) => {
    face.style.fill = "url(#" + svg.id + "-toast-" + face.dataset.toastFace + ")";
  });
}

const cameraDistance = 1100;
const cameraHeadroom = 190;
function burgerCamera(viewBox) {
  const yaw = (previewAngle * Math.PI) / 180;
  const pitch = (previewPitch * Math.PI) / 180;
  const cosYaw = Math.cos(yaw),
    sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch),
    sinPitch = Math.sin(pitch);
  const centerY = (viewBox[1] + cameraHeadroom) / 2;
  const eye = {
    x: -cameraDistance * cosPitch * sinYaw,
    y: centerY - cameraDistance * sinPitch,
    z: cameraDistance * cosPitch * cosYaw,
  };
  const depth = ([x, z]) => z * cosYaw - x * sinYaw;
  function toCamera(x, y, z) {
    const vertical = y - centerY;
    const forward = depth([x, z]);
    return {
      x: x * cosYaw + z * sinYaw,
      y: vertical * cosPitch + forward * sinPitch,
      z: forward * cosPitch - vertical * sinPitch,
    };
  }
  function project(x, y, z) {
    const point = toCamera(x, y, z);
    const perspective = cameraDistance / (cameraDistance - point.z);
    return [180 + point.x * perspective, centerY + point.y * perspective];
  }
  return { eye, depth, toCamera, project };
}

// Layer poses are animated in model coordinates. Only the projected faces are drawn.
function paintBlockLayer(node, camera, pose) {
  const name = node.dataset.layer.toLowerCase();
  const height = Number(node.dataset.height);
  let faces = node.firstElementChild;
  if (!faces) {
    faces = document.createElementNS(node.namespaceURI, "g");
    node.append(faces);
  }
  faces.setAttribute("transform", "translate(" + -pose.x + " " + -pose.y + ")");
  if (isSauce(node.dataset.layer)) faces = sauceGrowth(faces);
  const offsetX = pose.x;
  const worldY = pose.y;
  let kind = name;
  if (name.startsWith("regular bun")) kind = "bun";
  else if (name.includes("protein") || name.includes("lettuce")) kind = "lettuce";
  else if (name.includes("tomato")) kind = "tomato";
  else if (name.includes("onion")) kind = name.includes("grilled") ? "grilled" : "onion";
  else if (name.includes("pickles")) kind = "pickle";
  else if (name.includes("chilies")) kind = "chilies";
  else if (name.startsWith("patty")) kind = "patty";
  else if (name.startsWith("cheese")) kind = draft.cold ? "cold" : "cheese";

  const [top, front, side, width] = blockStyles[kind];
  const project = ([x, z], y) => {
    const point = camera.project(x, worldY + y, z);
    return [point[0] + offsetX, point[1]].join(",");
  };
  let index = 0;
  function polygon(points, fill, toastFace) {
    let face = faces.children[index++];
    if (!face) {
      face = document.createElementNS(node.namespaceURI, "polygon");
      faces.append(face);
    }
    face.setAttribute("points", points.join(" "));
    face.setAttribute("fill", fill);
    face.removeAttribute("stroke");
    face.removeAttribute("stroke-width");
    if (toastFace !== undefined) {
      face.dataset.toastFace = String(toastFace);
      face.style.fill = "url(#" + node.ownerSVGElement.id + "-toast-" + toastFace + ")";
    } else if (face.hasAttribute("data-toast-face")) {
      face.removeAttribute("data-toast-face");
      face.style.removeProperty("fill");
    }
    return face;
  }
  function square(x, z, size) {
    const r = size / 2;
    return [
      [x - r, z - r],
      [x + r, z - r],
      [x + r, z + r],
      [x - r, z + r],
    ];
  }
  function box(x, z, size, y, h) {
    const corners = square(x, z, size);
    const face = (a, b, color, tone) =>
      polygon(
        [project(a, y), project(b, y), project(b, y + h), project(a, y + h)],
        color,
        kind === "bun" ? tone : undefined,
      );
    if (camera.eye.x < corners[0][0]) face(corners[0], corners[3], side, 2);
    if (camera.eye.x > corners[1][0]) face(corners[1], corners[2], side, 2);
    if (camera.eye.z > corners[3][1]) face(corners[3], corners[2], front, 1);
    if (camera.eye.z < corners[0][1]) face(corners[0], corners[1], front, 1);
    if (camera.eye.y > worldY + y + h)
      polygon(
        corners.map((point) => project(point, y + h)),
        side,
        kind === "bun" ? 2 : undefined,
      );
    if (camera.eye.y < worldY + y)
      polygon(
        corners.map((point) => project(point, y)),
        top,
        kind === "bun" ? 0 : undefined,
      );
  }
  if (name.startsWith("chopped") && (name.includes("onion") || kind === "chilies")) {
    const pieces = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        if ((row * 3 + col * 5) % 11 === 2) continue;
        const size = kind === "chilies" ? 16 : 26;
        pieces.push([(col - 2) * 34 + (row % 2) * 5, (row - 2) * 34, size + ((row + col) % 4) * 2]);
      }
    }
    pieces.sort((a, b) => camera.depth(a) - camera.depth(b));
    for (const [x, z, size] of pieces) box(x, z, size, 2, Math.max(4, height - 5));
  } else {
    box(0, 0, width, 0, Math.max(4, height - 0.5));
    if ((kind === "onion" || kind === "grilled") && camera.eye.y < worldY) {
      for (const size of [150, 116, 82, 46]) {
        const ring = polygon(
          square(0, 0, size).map((point) => project(point, 0)),
          "none",
        );
        ring.setAttribute("stroke", front);
        ring.setAttribute("stroke-width", "2.5");
      }
    }
  }
  if (name === "regular bun-top" && camera.eye.y < worldY) {
    const seeds = [
      [-76, -35],
      [-32, -45],
      [17, -33],
      [65, -42],
      [-58, 4],
      [-10, 11],
      [41, -2],
      [81, 15],
      [-67, 39],
      [-21, 39],
      [27, 44],
      [63, 43],
    ];
    for (const [u, v] of seeds) {
      polygon(
        [
          [u - 5, v - 2],
          [u + 3, v - 3],
          [u + 6, v + 2],
          [u - 2, v + 3],
        ].map((point) => project(point, 0)),
        "#fff0b6",
      );
    }
  }
  while (faces.children.length > index) faces.lastElementChild.remove();
}

let previousModel = "",
  viewBoxFrame = 0,
  cameraFrame = 0,
  targetViewBox;
const stackDuration = 310;
const stackLift = 104;
const slideDistance = 72;
const stackPose = (y, x = 0) => "translate(" + x + "px, " + y + "px)";
const isSauce = (key) => Object.hasOwn(sauceNames, key);
function sauceGrowth(parent) {
  return (
    parent.querySelector(":scope > .sauce-growth") ??
    (() => {
      const group = document.createElementNS(parent.namespaceURI, "g");
      group.setAttribute("class", "sauce-growth");
      parent.append(group);
      return group;
    })()
  );
}
function animateSauce(node, frames, motion) {
  const growth = node.querySelector(".sauce-growth");
  growth.getAnimations().forEach((animation) => animation.cancel());
  growth.animate(frames, { ...motion, fill: "none" });
}
function renderedPose(node) {
  const style = getComputedStyle(node);
  const matrix = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform);
  return { x: matrix.m41, y: matrix.m42, opacity: Number(style.opacity) };
}
function paintCamera(svg, viewBox, readPose) {
  const layers = Array.from(svg.querySelectorAll(":scope > [data-layer]"));
  const direction = previewPitch < 0 ? -1 : 1;
  const ordered = [...layers].sort(
    (a, b) => direction * (Number(a.dataset.order) - Number(b.dataset.order)),
  );
  if (ordered.some((node, index) => node !== layers[index])) svg.append(...ordered);
  const poses = layers.map(readPose);
  const camera = burgerCamera(viewBox);
  layers.forEach((node, index) => paintBlockLayer(node, camera, poses[index]));
  return layers;
}
function paintPreviewCamera() {
  cancelAnimationFrame(cameraFrame);
  const svg = $("burger");
  const viewBox = svg.getAttribute("viewBox").split(/\s+/).map(Number);
  const layers = paintCamera(svg, viewBox, renderedPose);
  if (
    layers.some((node) =>
      node
        .getAnimations()
        .some((animation) => animation.pending || animation.playState === "running"),
    )
  ) {
    cameraFrame = requestAnimationFrame(paintPreviewCamera);
  }
}
function setViewBox(svg, target, animate) {
  cancelAnimationFrame(viewBoxFrame);
  const from = (svg.getAttribute("viewBox") || target.join(" ")).split(/\s+/).map(Number);
  if (!animate || from.some(Number.isNaN)) {
    svg.setAttribute("viewBox", target.join(" "));
    return;
  }
  const started = performance.now(),
    duration = stackDuration;
  function tick(now) {
    const p = Math.min(1, (now - started) / duration),
      e = 1 - Math.pow(1 - p, 3);
    svg.setAttribute("viewBox", target.map((v, i) => from[i] + (v - from[i]) * e).join(" "));
    if (p < 1) viewBoxFrame = requestAnimationFrame(tick);
  }
  viewBoxFrame = requestAnimationFrame(tick);
}
function draw() {
  const svg = $("burger"),
    ns = "http://www.w3.org/2000/svg";
  const model = JSON.stringify([
    draft.bun,
    draft.toast,
    draft.meat,
    draft.cheese,
    draft.cold,
    draft.cook,
    effectiveOnions(),
    draft.veg,
    draft.vegSide,
    draft.tomatoVegSide,
    draft.spread,
    draft.ketchup,
    draft.mustard,
    draft.extra,
  ]);
  if (model === previousModel) return;
  const canAnimate =
    previousModel !== "" && svg.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  previousModel = model;
  const previous = Array.from(svg.querySelectorAll(":scope > [data-layer]")).sort(
    (a, b) => Number(a.dataset.order) - Number(b.dataset.order),
  );
  const existing = new Map(previous.map((node) => [node.dataset.layer, node]));
  let y = 0;
  const desired = [];
  function layer(key, height, appearance = "") {
    y -= height;
    desired.push({ key, y, height, appearance });
    y -= 0.35;
  }
  function wrapper(top) {
    const key = draft.bun + (top ? "-top" : "-bottom");
    const height = {
      "Regular bun": top ? 58 : 26,
      "Protein Style": 32,
      "Tomato wrap": 22,
      "Whole grilled onion wrap": 20,
    }[draft.bun];
    if (height) layer(key, height);
  }
  wrapper(false);
  for (const key of Object.keys(sauceNames)) {
    const level = draft[key];
    if (level !== "None") layer(key, { Light: 6, Regular: 10, Extra: 14 }[level], level);
  }
  for (let i = 0; i < Math.max(draft.meat, draft.cheese); i++) {
    if (i < draft.meat) layer("patty-" + i, 29);
    if (i < draft.cheese) layer("cheese-" + i, 7, draft.cold);
  }
  for (const value of effectiveOnions()) layer(value, 16);
  if (draft.veg.includes("Pickles")) layer("Pickles", 14);
  if (draft.extra.includes("Extra pickles")) layer("Extra pickles", 14);
  if (draft.veg.includes("Tomato") && !servedOnSide("Tomato")) layer("Tomato", 22);
  if (draft.extra.includes("Extra tomato") && !servedOnSide("Tomato")) layer("Extra tomato", 22);
  if (draft.veg.includes("Lettuce") && !servedOnSide("Lettuce")) layer("Lettuce", 19);
  if (draft.extra.includes("Extra lettuce") && !servedOnSide("Lettuce")) layer("Extra lettuce", 19);
  if (draft.veg.includes("Chopped chilies")) layer("Chopped chilies", 10);
  wrapper(true);
  const keys = new Set(desired.map((layer) => layer.key));
  const animate =
    canAnimate &&
    (previous.some((node) => node.dataset.exiting || !keys.has(node.dataset.layer)) ||
      desired.some((layer) => Number(existing.get(layer.key)?.dataset.y) !== layer.y));
  const oldHeight = Math.max(
    100,
    ...previous.filter((node) => !node.dataset.exiting).map((node) => -Number(node.dataset.y)),
  );
  const newHeight = Math.max(100, -y);
  const openY = (offset, height) => offset - Math.min(1, -offset / height) * stackLift;
  const motion = { duration: stackDuration, fill: "both" };
  const paintOrder = [];
  for (const { key, y: target, height, appearance } of desired) {
    const cached = existing.get(key);
    const node = cached ?? document.createElementNS(ns, "g");
    const sauce = isSauce(key),
      slide = sauce ? 0 : slideDistance;
    const returning = Boolean(node.dataset.exiting);
    const oldThickness = Number(node.dataset.height);
    const oldY = cached ? Number(node.dataset.y) : target;
    const openTarget = openY(target, newHeight);
    const start = cached && animate ? renderedPose(node) : { x: slide, y: openTarget, opacity: 0 };
    if (animate || !canAnimate) node.getAnimations().forEach((animation) => animation.cancel());
    node.dataset.layer = key;
    node.dataset.height = String(height);
    delete node.dataset.exiting;
    const styleKey = height + ":" + appearance;
    if (node.dataset.appearance !== styleKey) {
      node.replaceChildren();
      if (sauce) {
        const faces = document.createElementNS(ns, "g");
        node.append(faces);
        sauceGrowth(faces);
      }
      node.dataset.appearance = styleKey;
    }
    node.dataset.y = String(target);
    node.style.transform = stackPose(target);
    paintOrder.push(node);
    if (!animate) continue;
    if (sauce && (!cached || returning || oldThickness !== height)) {
      const fromScale = cached && !returning ? "1 " + oldThickness / height : ".12";
      animateSauce(
        node,
        [
          { offset: 0, scale: fromScale },
          { offset: 0.27, scale: fromScale },
          { offset: 0.72, scale: "1" },
          { offset: 1, scale: "1" },
        ],
        motion,
      );
    }
    const movement = node.animate(
      [
        {
          offset: 0,
          opacity: start.opacity,
          transform: stackPose(start.y, start.x),
          easing: "ease-out",
        },
        {
          offset: 0.27,
          opacity: start.opacity,
          transform: cached ? stackPose(openY(oldY, oldHeight)) : stackPose(openTarget, slide),
          easing: "ease-in-out",
        },
        { offset: 0.65, opacity: 1, transform: stackPose(openTarget), easing: "ease-in-out" },
        { offset: 1, opacity: 1, transform: stackPose(target) },
      ],
      motion,
    );
    movement.onfinish = () => movement.cancel();
  }
  for (const [index, node] of previous.entries()) {
    if (keys.has(node.dataset.layer)) continue;
    const start = animate && renderedPose(node);
    node.getAnimations().forEach((animation) => animation.cancel());
    if (!animate) {
      node.remove();
      continue;
    }
    node.dataset.exiting = "true";
    // Anchor the fading layer to its next surviving neighbor.
    const neighbor = previous.slice(index + 1).find((item) => keys.has(item.dataset.layer));
    paintOrder.splice(neighbor ? paintOrder.indexOf(neighbor) : paintOrder.length, 0, node);
    const open = openY(Number(node.dataset.y), oldHeight);
    const slide = isSauce(node.dataset.layer) ? 0 : -slideDistance;
    if (!slide)
      animateSauce(
        node,
        [
          { offset: 0, scale: "1" },
          { offset: 0.27, scale: "1" },
          { offset: 0.65, scale: ".12" },
          { offset: 1, scale: ".12" },
        ],
        motion,
      );
    const exit = node.animate(
      [
        {
          offset: 0,
          opacity: start.opacity,
          transform: stackPose(start.y, start.x),
          easing: "ease-out",
        },
        { offset: 0.27, opacity: start.opacity, transform: stackPose(open), easing: "ease-in-out" },
        { offset: 0.65, opacity: 0, transform: stackPose(open, slide) },
        { offset: 1, opacity: 0, transform: stackPose(open, slide) },
      ],
      motion,
    );
    exit.onfinish = () => node.remove();
  }
  paintOrder.forEach((node, index) => {
    node.dataset.order = String(index);
    svg.append(node);
  });
  updateToast(svg);
  const above = cameraHeadroom,
    below = 110;
  const nextViewBox = [-18, y - above, 396, Math.max(100, -y + above + below)];
  if (animate || !canAnimate || targetViewBox?.[1] !== nextViewBox[1]) {
    setViewBox(svg, nextViewBox, animate);
  }
  targetViewBox = nextViewBox;
  paintPreviewCamera();
}

function modifierLabel(value, language, state = draft) {
  if (language === "en") return ingredientName(value);
  if (value === ratioText("en", state)) return ratioText(language, state);
  const translated = ingredientTranslation(value);
  return translated?.[language === "ja" ? 1 : 0] ?? ingredientName(value);
}
function defaultDutchmanSides(state = draft) {
  if (!flyingWrap(state) && !bareDutchman(state)) return [];
  return defaults.veg
    .filter((value) => state.veg.includes(value) && servedOnSide(value, state))
    .map((value) => value + " on the side");
}
function renderMods(id) {
  const language = id === "bigMods" ? "en" : lang;
  const hidden = new Set(defaultDutchmanSides());
  const notes = id === "bigMods" ? staffMods() : mods().filter((value) => !hidden.has(value));
  const list = $(id);
  const existing = new Map(Array.from(list.children, (tag) => [tag.dataset.modifier, tag]));
  const added = [];
  const tags = notes.map((value) => {
    const caption = modifierLabel(value, language);
    const previous = existing.get(value);
    if (previous) {
      existing.delete(value);
      setAnimatedText(previous, caption);
      return previous;
    }
    const tag = el("span", caption);
    tag.dataset.modifier = value;
    const tone = [
      [/^No |^Light spread$/i, "red"],
      [/^Add |^Extra |^(Light (ketchup|mustard)|Pickles|Chopped chilies)$/i, "green"],
      [/onion/i, "purple"],
      [/lettuce|pickle/i, "blue"],
      [/tomato|chili/i, "orange"],
      [/mustard|cheese/i, "gold"],
      [/spread|toast|done/i, "orange"],
    ].find(([pattern]) => pattern.test(value));
    if (tone) tag.dataset.tone = tone[1];
    added.push(tag);
    return tag;
  });
  if (list.children.length !== tags.length || tags.some((tag, i) => list.children[i] !== tag)) {
    list.replaceChildren(...tags);
  }
  added.forEach(revealOption);
}
let showCalories = false;
try {
  showCalories = localStorage.getItem("milifix-burger-calories") === "on";
} catch {}
const caloriePanel = el("p"),
  calorieTotal = el("strong"),
  calorieNote = el("small"),
  nutritionLink = el("a");
caloriePanel.id = "calorieEstimate";
caloriePanel.hidden = true;
caloriePanel.className = "calories-note muted";
calorieTotal.setAttribute("aria-live", "polite");
nutritionLink.href = "https://www.in-n-out.com/menu/nutrition-info";
bindText(nutritionLink, () => message("nutritionData"));
caloriePanel.append(calorieTotal, el("br"), calorieNote, " · ", nutritionLink);
$("showOrder").before(caloriePanel);
function renderCalories() {
  showOption(caloriePanel, showCalories);
  if (!showCalories) return;
  const { total, unknownDrink } = estimateCalories();
  calorieTotal.textContent = message("estimatedCurrentSelection") + " ≈ " + total + " kcal";
  const drink = unknownDrink ? drinkDescription(draft) : "";
  calorieNote.textContent = unknownDrink
    ? phrase("calorieExclusion", { name: drink })
    : message("customPortionsAreEstimates");
}
function animateCount(e, value) {
  const old = e.dataset.value;
  if (old === String(value)) return;
  e.dataset.value = String(value);
  const next = el("span", String(value));
  e.replaceChildren(next);
  if (old === undefined || matchMedia("(prefers-reduced-motion: reduce)").matches || !next.animate)
    return;
  const prev = el("span", old);
  prev.setAttribute("aria-hidden", "true");
  e.prepend(prev);
  const d = Number(value) > Number(old) ? 1 : -1;
  const opts = { duration: stackDuration, easing: "cubic-bezier(.22,.68,.22,1)", fill: "both" };
  prev.animate(
    [
      { transform: "translateY(0)", opacity: 1 },
      { transform: "translateY(" + -d * 100 + "%)", opacity: 0 },
    ],
    opts,
  ).onfinish = () => prev.remove();
  next.animate(
    [
      { transform: "translateY(" + d * 100 + "%)", opacity: 0 },
      { transform: "translateY(0)", opacity: 1 },
    ],
    opts,
  ).onfinish = () => {
    next.getAnimations().forEach((x) => x.cancel());
  };
}
function render() {
  sideRenders.forEach((update) => update());
  for (const k of Object.keys(draft)) {
    const e = $(k);
    if (e) {
      if (k === "cold") e.checked = draft[k];
      else if (e.tagName === "OUTPUT") animateCount(e, draft[k]);
      else e.value = draft[k];
    }
  }
  document.querySelectorAll("input[data-key]").forEach((e) => {
    e.checked = (e.dataset.key === "onions" ? effectiveOnions() : draft[e.dataset.key]).includes(
      e.value,
    );
    if (e.dataset.key === "veg" && e.value === "Lettuce") {
      e.disabled = draft.bun === "Protein Style";
      e.closest("label").hidden = e.disabled;
    }
  });
  document.querySelectorAll("[data-count-key]").forEach((b) => {
    const v = draft[b.dataset.countKey],
      wasDisabled = b.disabled;
    b.disabled =
      b.dataset.countMin !== undefined
        ? v <= Number(b.dataset.countMin)
        : v >= Number(b.dataset.countMax);
    if (wasDisabled && !b.disabled) revealOption(b);
  });
  $("toast").disabled = draft.bun !== "Regular bun";
  $("cook").disabled = !draft.meat;
  $("salt").disabled = !draft.meat;
  $("cold").disabled = !draft.cheese;
  $("size").disabled = draft.drink === "No drink";
  document
    .querySelectorAll('[data-key="fryextra"]')
    .forEach((e) => (e.disabled = draft.fries === "No fries"));
  document.querySelectorAll("[data-option-key]").forEach((b) => {
    const k = b.dataset.optionKey;
    b.setAttribute("aria-pressed", String(draft[k] === b.dataset.optionValue));
    b.disabled = $(k).disabled;
  });
  document.querySelectorAll("[data-option-group]").forEach((group) => {
    showOption(group, !$(group.dataset.optionGroup).disabled);
  });
  showOption($("cold").closest("label"), !$("cold").disabled);
  showOption($("cook").closest(".module"), !$("cook").disabled);
  const next = previewName();
  setAnimatedText($("name"), next);
  setAnimatedText($("ratio"), ratioText(lang));
  showOption($("ratio"), baseName() !== ratioText("en") && rules.hasBurgerIngredients(draft));
  renderMods("mods");
  renderCalories();
  $("warning").textContent =
    ["Whole grilled onion wrap", "Tomato wrap"].includes(draft.bun) ||
    draft.cold ||
    draft.cook === "Well done meat" ||
    draft.drink === "Root Beer Float" ||
    (draft.size === "Extra large" && draft.drink !== "Drink Cup")
      ? message("askStaffAboutSpecialRequests")
      : "";
  draw();
  save();
  renderOrder();
}
function changed() {
  $("resumeOrder").hidden = true;
  lastAdd.clear();
  render();
}
let editingEntry = null,
  beforeEdit = null,
  cartSignature = "";
const canPrint = (entry) => !entry.recipe || rules.hasBurgerIngredients(entry.recipe);
let revision = -1,
  undo = null,
  undoTimer = 0;
function activeUndo() {
  return undo && undo.expires > Date.now() ? undo : null;
}
function updateUndoButtons() {
  const active = activeUndo();
  $("undoClear").hidden = active?.kind !== "clear";
  $("undoRemove").hidden = active?.kind !== "remove";
  showOption($("quickUndo"), Boolean(active) && !editingEntry);
  if (active)
    $("quickUndo").textContent = message(active.kind === "clear" ? "undoClear" : "undoRemoval");
}
function applyCart(snapshot) {
  if (snapshot.revision <= revision) return;
  revision = snapshot.revision;
  cart = snapshot.entries;
  undo = snapshot.undo ?? null;
  clearTimeout(undoTimer);
  if (activeUndo()) undoTimer = setTimeout(updateUndoButtons, undo.expires - Date.now() + 10);
  if (!orderReady) return;
  if (editingEntry && !cart.some((entry) => entry.id === editingEntry.id)) {
    editingEntry = null;
    beforeEdit = null;
    save();
    setStatus(...labels("thatItemWasRemovedYourChangesAre"));
  }
  renderOrder();
  if ($("orderDialog").open && $("orderDialog").dataset.view === "order") renderStaffOrder();
}
function forgetSavedOrder(snapshot) {
  editingEntry = null;
  beforeEdit = null;
  draft = fresh();
  lastAdd.clear();
  revision = -1;
  lastDraft = JSON.stringify({ state: draft, editing: null });
  try {
    const { burgerDraft, ...navigation } = history.state ?? {};
    if (burgerDraft) history.replaceState(navigation, "");
  } catch {}
  try {
    for (const key of [draftKey, "milifix-burger-v2", "milifix-burger-v1"])
      localStorage.removeItem(key);
  } catch {}
  applyCart(snapshot);
  if (orderReady) render();
}
const orderStore = createOrderStore(
  Array.isArray(previousStorage?.cart)
    ? previousStorage.cart.map(loadCartItem).filter(Boolean)
    : [],
  applyCart,
  forgetSavedOrder,
);
async function changeCart(change) {
  try {
    return await orderStore.mutate(change);
  } catch {
    setOrderError("theOrderCouldNotBeSavedTry");
    return null;
  }
}
const burgerLine = (recipe) =>
  [name(recipe), ...staffMods(recipe).map((value) => "  • " + ingredientName(value))].join("\n");
const maxItemQuantity = 10;

function orderedBurgerQuantity(entries, recipe, excludedId) {
  const identity = burgerLine(recipe);
  return entries.reduce(
    (total, entry) =>
      entry.id !== excludedId &&
      !entry.side &&
      entry.recipe &&
      burgerLine(entry.recipe) === identity
        ? total + cartQuantity(entry)
        : total,
    0,
  );
}

function showQuantityLimit() {
  setOrderError("limitOf10ForTheSameBurger");
}

function sideDescription(recipe, localized = false) {
  const line = (localized ? localizedSides(recipe) : sides(recipe))[0];
  return line.replace(/^\d+ × /, "");
}
function writeEntryRecipe(entry, recipe) {
  if (entry.side) {
    entry.sideRecipe = recipe;
    entry.legacy = cartQuantity(entry) + " × " + sideDescription(recipe);
  } else entry.recipe = recipe;
}
function orderText() {
  const groups = new Map(),
    lines = [];
  for (const entry of cart.filter(canPrint)) {
    const recipe = entryRecipe(entry);
    if (!recipe) {
      lines.push(entry.legacy);
      continue;
    }
    const description = entry.side ? sideDescription(recipe) : burgerLine(recipe);
    const key = (entry.side ?? "burger") + "\n" + description;
    if (!groups.has(key)) {
      const group = { description, qty: 0, sides: new Map() };
      groups.set(key, group);
      lines.push(group);
    }
    const group = groups.get(key);
    group.qty += cartQuantity(entry);
    for (const side of entry.side ? [] : sides(recipe)) {
      const [quantity, description] = side.split(" × ", 2);
      group.sides.set(description, (group.sides.get(description) ?? 0) + Number(quantity));
    }
  }
  return lines
    .map((line) =>
      typeof line === "string"
        ? line
        : [
            line.qty + " × " + line.description,
            ...Array.from(line.sides, ([description, qty]) => qty + " × " + description),
          ].join("\n"),
    )
    .join("\n\n");
}
function cartQuantity(entry) {
  return (
    entryRecipe(entry)?.[quantityField(entry.side)] ??
    (Number(entry.legacy.match(/^\s*(\d+)\s*[×x]\s*/i)?.[1]) || 1)
  );
}
function orderCounts() {
  const totals = { burger: 0, fries: 0, drink: 0 };
  for (const entry of cart.filter(canPrint)) {
    const recipe = entryRecipe(entry);
    if (!recipe) {
      for (const [index, line] of entry.legacy.split("\n").entries()) {
        const match = line.match(/^\s*(\d+)\s*[×x]\s*(.+)/i);
        if (!match) continue;
        const [, qty, description] = match;
        if (/fries\b/i.test(description)) totals.fries += Number(qty);
        else if (/shake|float|drink cup/i.test(description)) totals.drink += Number(qty);
        else if (index === 0) totals.burger += Number(qty);
      }
      continue;
    }
    totals[entry.side ?? "burger"] += cartQuantity(entry);
    if (!entry.side) {
      if (recipe.fries !== "No fries") totals.fries++;
      if (recipe.drink !== "No drink") totals.drink += recipe.drinkQty;
    }
  }
  return totals;
}
function orderSummary(english = false, counts = orderCounts()) {
  const language = english ? "en" : lang;
  const { burger, fries, drink } = counts;
  return [
    burger && phrase(burger === 1 ? "burgerTotal" : "burgersTotal", { count: burger }, language),
    fries && phrase(fries === 1 ? "friesTotal" : "friesOrdersTotal", { count: fries }, language),
    drink && phrase(drink === 1 ? "drinkTotal" : "drinksTotal", { count: drink }, language),
  ]
    .filter(Boolean)
    .join(" · ");
}
function staffOrderText() {
  const summary = orderSummary(true);
  return summary ? "Total: " + summary + "\n\n" + orderText() : orderText();
}
function cartLineButton(text, index, action, handler) {
  const button = el("button", text);
  button.type = "button";
  button.dataset.lineIndex = index;
  button.dataset.lineAction = action;
  button.onclick = handler;
  return button;
}
function ownerField(entry, index) {
  const field = el("label"),
    input = el("input");
  field.className = "pos-owner";
  field.append(el("span", message("nameOptional")), input);
  input.type = "text";
  input.autocomplete = "off";
  input.maxLength = 40;
  input.dataset.ownerId = entry.id;
  input.defaultValue = entry.owner ?? "";
  input.setAttribute("aria-label", phrase("nameForItem", { count: index + 1 }));
  input.onchange = () => {
    const owner = input.value.trim();
    input.value = input.defaultValue = owner;
    if (owner === (entry.owner ?? "")) return;
    changeCart((snapshot) => {
      const current = snapshot.entries.find((item) => item.id === entry.id);
      if (current) current.owner = owner;
    });
  };
  input.onkeydown = (event) => {
    if (event.key === "Enter") input.blur();
  };
  return field;
}
const newId = () =>
  crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
const undoRecord = (kind, entries, index = 0) => ({
  id: newId(),
  kind,
  entries,
  index,
  expires: Date.now() + 30000,
});
let removalPending = false;
let nextRemovalAt = 0;
async function removeItem(entry) {
  if (removalPending || performance.now() < nextRemovalAt) return;
  removalPending = true;
  try {
    const result = await changeCart((snapshot) => {
      const position = snapshot.entries.findIndex((item) => item.id === entry.id);
      const item = snapshot.entries[position];
      if (!item || JSON.stringify(item) !== JSON.stringify(entry)) return false;
      snapshot.entries.splice(position, 1);
      snapshot.undo = undoRecord("remove", [item], position);
      snapshot.cleared = [];
      return true;
    });
    if (result) {
      setStatus(...labels("itemRemoved"));
      $("undoRemove").focus({ preventScroll: true });
    } else if (result === false) {
      setOrderError("thisItemChangedInAnotherTabCheck");
    }
  } finally {
    removalPending = false;
    nextRemovalAt = performance.now() + 400;
  }
}
async function editLine(entry) {
  if (!entryRecipe(entry)) return;
  if (
    editingEntry &&
    JSON.stringify(selectedRecipe(editingEntry.side)) !==
      JSON.stringify(entryRecipe(editingEntry)) &&
    !(await askStartup(
      message("discardUnsavedChanges"),
      message("switchingItemsLeavesTheSavedOrderUnchanged"),
      message("keepEditing"),
      message("discardAndSwitch"),
    ))
  )
    return;
  entry = cart.find((item) => item.id === entry.id);
  if (!entry) return;
  if (!editingEntry) beforeEdit = draft;
  editingEntry = entry;
  draft = validate(
    entry.side ? { ...beforeEdit, ...sideFields(entry.side, entryRecipe(entry)) } : entry.recipe,
  );
  clearRecipeParam();
  cartScroll = null;
  $("cartDialog").close();
  restoreCartPanel();
  render();
  setStatus();
  if (entry.side) {
    const button = $(sideOptions[entry.side].button);
    button.closest(".module").scrollIntoView({ block: "start" });
    button.focus({ preventScroll: true });
  } else {
    $("builder").scrollIntoView({ block: "start" });
    $("expand").focus({ preventScroll: true });
  }
}
function finishEdit() {
  if (!editingEntry) return;
  draft = beforeEdit;
  editingEntry = null;
  beforeEdit = null;
}
function renderCart() {
  const signature = JSON.stringify([lang, editingEntry?.id, cart]);
  if (signature === cartSignature) return;
  cartSignature = signature;
  const focused = document.activeElement;
  const caughtFocus = focused?.dataset;
  const focusedEntry = focused?.closest("[data-cart-entry]")?.dataset.cartEntry;
  const ownerDraft =
    caughtFocus?.ownerId && focused.value !== focused.defaultValue ? focused.value : null;
  const queue = $("queue");
  const expandedSides = new Set(
    Array.from(
      queue.querySelectorAll(".pos-side-details[open]"),
      (node) => node.closest("[data-cart-entry]").dataset.cartEntry,
    ),
  );
  const queueBounds = queue.getBoundingClientRect();
  const visible =
    orderReady &&
    menuReady &&
    !reducedMotion.matches &&
    queueBounds.bottom >= 0 &&
    queueBounds.top < window.innerHeight;
  const previousRows = visible
    ? new Map(
        Array.from(queue.children, (row) => [
          row.dataset.cartEntry,
          row.getBoundingClientRect().top,
        ]),
      )
    : null;
  const rows = [];
  cart.forEach((entry, index) => {
    const item = el("li"),
      heading = el("div"),
      title = el("strong"),
      actions = el("div"),
      details = el("p");
    item.dataset.cartEntry = entry.id;
    heading.className = "pos-line-head";
    title.className = "pos-line-title";
    actions.className = "pos-line-actions";
    details.className = "pos-line-detail";
    heading.append(title);
    const recipe = entryRecipe(entry);
    if (recipe) {
      const quantity = cartQuantity(entry);
      title.textContent = entry.side ? sideDescription(recipe, true) : previewName(recipe);
      if (!entry.side)
        details.textContent = canPrint(entry)
          ? [
              ...mods(recipe).map((value) => modifierLabel(value, lang, recipe)),
              ...localizedSides(recipe),
            ].join("\n")
          : message("editThisItemToIncludeItOn");
      const step = el("div"),
        count = el("output", String(quantity));
      step.className = "pos-line-step";
      const change = async (delta) => {
        const result = await changeCart((snapshot) => {
          const current = snapshot.entries.find((item) => item.id === entry.id);
          if (!current) return;
          const currentRecipe = entryRecipe(current);
          if (
            delta > 0 &&
            !current.side &&
            orderedBurgerQuantity(snapshot.entries, currentRecipe) >= maxItemQuantity
          )
            return "quantity";
          const field = quantityField(current.side);
          writeEntryRecipe(current, {
            ...currentRecipe,
            [field]: clamp(cartQuantity(current) + delta, 1, maxItemQuantity),
          });
        });
        if (result === "quantity") showQuantityLimit();
      };
      const minus = cartLineButton("−", index, "minus", () => change(-1));
      const plus = cartLineButton("+", index, "plus", () => change(1));
      const itemQuantity = message(sideOptions[entry.side]?.quantity ?? "burgerQuantityLabel");
      minus.setAttribute("aria-label", phrase("decreaseQuantity", { item: itemQuantity }));
      plus.setAttribute("aria-label", phrase("increaseQuantity", { item: itemQuantity }));
      minus.disabled = quantity <= 1 || entry.id === editingEntry?.id;
      plus.disabled =
        quantity >= maxItemQuantity ||
        entry.id === editingEntry?.id ||
        (!entry.side && orderedBurgerQuantity(cart, recipe) >= maxItemQuantity);
      step.append(minus, count, plus);
      (entry.side ? actions : heading).append(step);
      const edit = cartLineButton("", index, "edit", () => editLine(entry));
      edit.classList.add("pos-icon-action");
      edit.append(icon("pencil"));
      edit.title = message("edit");
      edit.setAttribute("aria-label", edit.title);
      edit.disabled = entry.id === editingEntry?.id;
      actions.append(edit);
    } else {
      const [first, ...rest] = entry.legacy.split("\n");
      title.textContent = first;
      details.textContent = rest.join("\n");
    }
    const remove = cartLineButton("", index, "remove", () => removeItem(entry));
    remove.classList.add("pos-icon-action");
    remove.append(icon("trash"));
    remove.title = message("remove");
    const number = index + 1;
    remove.setAttribute("aria-label", phrase("removeItemNumber", { count: number }));
    actions.append(remove);
    if (entry.side) {
      const panel = el("details");
      panel.className = "pos-side-details";
      panel.open = expandedSides.has(entry.id);
      const summary = el("summary");
      summary.dataset.lineAction = "summary";
      summary.dataset.lineIndex = index;
      summary.append(title, el("span", "× " + cartQuantity(entry)));
      panel.append(summary, ownerField(entry, index), actions);
      item.append(panel);
    } else {
      item.append(heading);
      if (details.textContent) item.append(details);
      const meta = el("div");
      meta.className = "pos-line-meta";
      meta.append(ownerField(entry, index), actions);
      item.append(meta);
    }
    rows.push(item);
  });
  queue.replaceChildren(...rows);
  if (previousRows) {
    const positions = rows.map((row) => row.getBoundingClientRect().top);
    rows.forEach((row, index) => {
      const before = previousRows.get(row.dataset.cartEntry);
      if (before === undefined) {
        revealOption(row);
        return;
      }
      const offset = before - positions[index];
      if (Math.abs(offset) < 1 || Math.abs(offset) > window.innerHeight) return;
      animateInterface(
        row,
        [{ transform: "translateY(" + offset + "px)" }, { transform: "none" }],
        220,
      );
    });
  }
  if (caughtFocus?.lineAction && focusedEntry) {
    const row = rows.find((node) => node.dataset.cartEntry === focusedEntry);
    const action = caughtFocus.lineAction;
    const button = row?.querySelector('[data-line-action="' + action + '"]');
    const alternate = row?.querySelector(
      '[data-line-action="' + (action === "plus" ? "minus" : "plus") + '"]',
    );
    if (button && !button.disabled) button.focus({ preventScroll: true });
    else if ((action === "plus" || action === "minus") && alternate && !alternate.disabled) {
      alternate.focus({ preventScroll: true });
    } else {
      $("ticketTitle").focus({ preventScroll: true });
    }
  }
  if (caughtFocus?.ownerId) {
    const input = Array.from(queue.querySelectorAll("[data-owner-id]")).find(
      (node) => node.dataset.ownerId === caughtFocus.ownerId,
    );
    if (input) {
      if (ownerDraft !== null) input.value = ownerDraft;
      input.focus({ preventScroll: true });
      input.setSelectionRange(focused.selectionStart, focused.selectionEnd);
    }
  }
}
function drinkDescription(state) {
  const name =
    lang === "en"
      ? state.drink
      : (ingredientTranslation(state.drink)?.[lang === "ja" ? 1 : 0] ?? state.drink);
  const size = lang === "en" ? state.size : tr(...drinkSizes[state.size]);
  return state.drinkQty + " × " + size + " " + name;
}
function localizedSides(state) {
  if (lang === "en") return sides(state);
  const labels = (value) =>
    ingredientTranslation(value)?.[lang === "ja" ? 1 : 0] ?? ingredientName(value);
  const result = [];
  if (state.fries !== "No fries") {
    const name = friesName(state.frytoppings);
    const toppings = state.frytoppings.map(
      (value) =>
        ({
          Cheese: message("cheeseFriesIngredient"),
          "Grilled onion": message("onionFriesIngredient"),
          Spread: message("spreadFriesIngredient"),
        })[value],
    );
    const animal = name === animalFriesName;
    const detail = [
      ...(animal ? [] : toppings),
      ...(state.frycook === "Regular" ? [] : [labels(state.frycook)]),
      ...state.fryextra.map(labels),
    ];
    result.push(
      "1 × " +
        (animal ? message("animalFries") : message("friesItem")) +
        (detail.length ? " · " + detail.join("、") : ""),
    );
  }
  if (state.drink !== "No drink") result.push(drinkDescription(state));
  return result;
}
function renderOrder() {
  const editing = Boolean(editingEntry);
  const editingSide = editingEntry?.side;
  const empty = !rules.hasBurgerIngredients(draft);
  const counts = orderCounts();
  const summary = orderSummary(false, counts);
  const editTitle = editing
    ? phrase("editingItemName", {
        name: editingSide
          ? sideDescription(entryRecipe(editingEntry), true)
          : previewName(entryRecipe(editingEntry)),
      })
    : "";
  showOption($("previewEditStatus"), editing && !editingSide);
  $("previewEditStatus").textContent = editTitle;
  showOption($("quickEdit"), editing);
  $("quickEditTitle").textContent = editTitle;
  const count = counts.burger + counts.fries + counts.drink;
  const orderButton = $("quickOrder");
  const countLabel = " " + phrase("orderWithCount", { count });
  if (orderButton.textContent !== countLabel) {
    const caption = el("span", countLabel);
    orderButton.replaceChildren(icon("receipt"), caption);
    if (orderButton.dataset.count !== String(count)) revealOption(caption);
    orderButton.dataset.count = String(count);
  }
  renderPendingSides();
  $("qtySlot").hidden = empty || Boolean(editingSide);
  $("orderCount").textContent = summary || message("0Items");
  const label = empty
    ? message("addIngredientsFirst")
    : editing && !editingSide
      ? message("saveChanges")
      : message("addBurger");
  for (const id of ["quickAdd", "previewAdd"]) {
    const sideSave = id === "quickAdd" && editingSide;
    $(id).disabled =
      !orderReady ||
      (sideSave
        ? draft[editingSide] === sideOptions[editingSide].none
        : empty || Boolean(editingSide));
    $(id).replaceChildren(
      icon(editing ? "check" : "plus"),
      document.createTextNode(" " + (sideSave ? message("saveChanges") : label)),
    );
  }
  for (const [kind, config] of Object.entries(sideOptions)) {
    const active = editingSide === kind;
    const button = $(config.button);
    button.disabled = !orderReady || draft[kind] === config.none || (editing && !active);
    button.replaceChildren(
      icon(active ? "check" : "plus"),
      document.createTextNode(" " + (active ? message("saveChanges") : message(config.add))),
    );
    $(config.button + "Cancel").hidden = !active;
  }
  $("expand").disabled = empty;
  $("showOrder").hidden = empty;
  $("cancelEditPreview").hidden = !editing || Boolean(editingSide);
  $("emptyOrder").hidden = cart.length > 0;
  $("namePrivacy").hidden = !cart.length;
  $("clear").hidden = !cart.length;
  updateUndoButtons();
  const canReview = cart.some(canPrint) || pendingSideKinds().length || pendingBurgerDraft();
  $("reviewOrder").hidden = !canReview;
  $("copyAll").hidden = !canReview;
  $("ticketDetails").hidden = !cart.some(canPrint);
  $("ticket").value = staffOrderText();
  renderCart();
  renderGroupRoom?.();
}
let statusMessage = [];
let statusTimer;
function setStatus(...labels) {
  clearTimeout(statusTimer);
  statusMessage = labels;
  $("quickNotice").removeAttribute("data-important");
  renderActionStatus();
  if (statusMessage.length) statusTimer = setTimeout(setStatus, 5500);
}
function setOrderError(key) {
  setStatus(...labels(key));
  $("quickNotice").dataset.important = "";
}
function renderActionStatus() {
  const message = statusMessage.length ? tr(...statusMessage) : "";
  for (const id of ["status", "previewNotice", "quickNotice"]) setAnimatedText($(id), message);
}
localized.push(renderActionStatus);
async function copy(v) {
  try {
    await navigator.clipboard.writeText(v);
    setStatus(...labels("copied"));
    if ($("orderDialog").open) $("reviewStatus").textContent = "Copied";
  } catch {
    if ($("orderDialog").open) $("orderDialog").close();
    setStatus(...labels("selectTextManually"));
    $("ticketDetails").open = true;
    $("ticket").focus();
    $("ticket").select();
  }
}
function clearRecipeParam() {
  const current = new URL(location.href);
  if (current.pathname === "/burger-builder") current.pathname += "/";
  current.searchParams.delete("recipe");
  const fragment = new URLSearchParams(current.hash.slice(1));
  if (fragment.has("recipe") || fragment.has("recipeV2")) {
    fragment.delete("recipe");
    fragment.delete("recipeV2");
    current.hash = fragment.toString();
  }
  if (current.href !== location.href) history.replaceState(history.state, "", current);
}
function closeWithMotion(dialog, value = dialog.returnValue) {
  if (!dialog.open || dialog.hasAttribute("data-closing")) return;
  if (reducedMotion.matches || !dialog.animate) {
    dialog.close(value);
    return;
  }

  const { opacity, transform } = getComputedStyle(dialog);
  dialog.dataset.closing = "";
  const position = dialog.id === "cartDialog" ? "translateY(16px)" : "translateY(6px)";
  const exit = dialog.animate(
    [
      { opacity, transform },
      { opacity: 0, transform: position },
    ],
    { duration: 135, easing: "cubic-bezier(.35,0,.7,1)", fill: "forwards" },
  );
  const finish = () => {
    if (dialog.open) dialog.close(value);
    exit.cancel();
    delete dialog.dataset.closing;
  };
  exit.finished.then(finish, finish);
}

for (const id of ["cartDialog", "startupDialog", "orderDialog", "feedbackDialog"]) {
  const dialog = $(id);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeWithMotion(dialog);
  });
}
$("startupDialog")
  .querySelector("form")
  .addEventListener("submit", (event) => {
    event.preventDefault();
    closeWithMotion($("startupDialog"), event.submitter?.value ?? "keep");
  });

function askDecision(
  title,
  message,
  keep,
  change,
  destructive = false,
  { items = [], cancel = "" } = {},
) {
  const dialog = $("startupDialog");
  if (dialog.open) return Promise.resolve("cancel");
  $("startupTitle").textContent = title;
  $("startupMessage").textContent = message;
  $("startupItems").replaceChildren(...items.map((item) => el("li", item)));
  $("startupItems").hidden = !items.length;
  $("startupBack").textContent = keep;
  $("startupAction").textContent = change ?? "";
  $("startupAction").hidden = !change;
  $("startupCancel").textContent = cancel || "";
  $("startupCancel").hidden = !cancel;
  $("startupBack").classList.toggle("primary", destructive || !change);
  $("startupAction").classList.toggle("primary", !destructive);
  dialog.returnValue = "cancel";
  const answer = new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue), {
      once: true,
    });
  });
  dialog.showModal();
  return answer;
}
async function askStartup(...options) {
  return (await askDecision(...options)) === "change";
}
async function initializeOrder() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const publicRecipe = fragment.get("recipeV2");
  const raw =
    publicRecipe ?? fragment.get("recipe") ?? new URLSearchParams(location.search).get("recipe");
  try {
    applyCart(await orderStore.read());
  } catch {
    setOrderError("theSavedOrderCouldNotBeOpened");
  }
  if (restoredDraft.editing) {
    const { id, side, recipe, before } = restoredDraft.editing;
    if (cart.some((entry) => entry.id === id)) {
      editingEntry = side
        ? { id, side, sideRecipe: validate(recipe) }
        : { id, recipe: validate(recipe) };
      beforeEdit = validate(before);
    }
  }
  let imported;
  if (raw !== null) {
    try {
      const parse = publicRecipe === null ? rules.sharedRecipe : rules.sharedPublicRecipe;
      imported = parse(JSON.parse(raw));
    } catch {}
    if (!imported || !rules.hasBurgerIngredients(imported)) {
      imported = null;
      await askStartup(
        message("invalidRecipeLink"),
        message("thisLinkIsUnreadableOrContainsAn"),
        message("ok"),
      );
    }
  }
  const customDraft = Boolean(editingEntry) || JSON.stringify(draft) !== JSON.stringify(defaults);
  let resumed = Boolean(history.state?.burgerDraft);
  try {
    resumed ||= sessionStorage.getItem("milifix-burger-session") === "active";
  } catch {}
  if (imported) {
    if (
      !customDraft ||
      JSON.stringify(draft) === JSON.stringify(imported) ||
      (await askStartup(
        message("openThisRecipe"),
        message("thisReplacesTheBurgerYouAreBuilding"),
        message("keepMyDraft"),
        message("loadRecipe"),
      ))
    ) {
      finishEdit();
      draft = imported;
    }
  } else if (raw === null && !resumed && (cart.length || customDraft)) {
    $("resumeOrder").hidden = false;
  }
  clearRecipeParam();
  try {
    sessionStorage.setItem("milifix-burger-session", "active");
  } catch {}
  orderReady = true;
  render();
}
function resetSelections() {
  draft = fresh();
  clearRecipeParam();
  render();
}
const reset = el("button"),
  cancelEditPreview = el("button");
const previewOrderActions = el("div"),
  previewAdd = el("button");
previewOrderActions.className = "preview-order-actions";
previewAdd.id = "previewAdd";
previewAdd.type = "button";
previewAdd.className = "primary";
const previewSides = el("button");
previewSides.id = "previewSides";
previewSides.type = "button";
previewSides.className = "pending-sides";
previewSides.hidden = true;
previewOrderActions.append(previewAdd, previewSides);
$("previewActions").after(previewOrderActions);
for (const [button, id] of [
  [reset, "reset"],
  [cancelEditPreview, "cancelEditPreview"],
]) {
  button.id = id;
  button.type = "button";
}
$("previewActions").append(reset, cancelEditPreview);
reset.onclick = () => {
  draft = { ...fresh(), ...allSideFields(draft), qty: draft.qty };
  clearRecipeParam();
  render();
  setStatus(...labels("burgerCustomizationsReset"));
};
let committing = false;
const lastAdd = new Map();
function appendSelection(snapshot, kind, recipe) {
  if (!kind && orderedBurgerQuantity(snapshot.entries, recipe) + recipe.qty > maxItemQuantity)
    return "quantity";
  const field = quantityField(kind);
  const match = snapshot.entries.find((entry) => {
    const selected = entryRecipe(entry);
    if (
      !selected ||
      entry.owner ||
      kind !== entry.side ||
      selected[field] + recipe[field] > maxItemQuantity
    )
      return false;
    return kind
      ? sideDescription(selected) === sideDescription(recipe)
      : !sides(recipe).length &&
          !sides(selected).length &&
          burgerLine(selected) === burgerLine(recipe);
  });
  if (match)
    writeEntryRecipe(match, {
      ...entryRecipe(match),
      [field]: cartQuantity(match) + recipe[field],
    });
  else if (snapshot.entries.length < 30) {
    const id = newId();
    const entry = kind ? { id, side: kind } : { id };
    writeEntryRecipe(entry, recipe);
    snapshot.entries.push(entry);
  } else return "full";
  if (snapshot.undo?.kind === "clear") snapshot.undo = null;
  snapshot.cleared = [];
  return "added";
}
function pendingSideKinds() {
  if (editingEntry) return [];
  return Object.keys(sideOptions).filter((kind) => draft[kind] !== sideOptions[kind].none);
}
function renderPendingSides() {
  const pending = pendingSideKinds();
  for (const id of ["quickSides", "previewSides", "orderSides"]) {
    const button = $(id);
    showOption(button, Boolean(pending.length) && orderReady);
    if (!pending.length) continue;
    button.textContent = message(
      pending.length === 2
        ? "addSelectedFriesAndDrink"
        : pending[0] === "fries"
          ? "addSelectedFries"
          : "addSelectedDrink",
    );
  }
}

function pendingBurgerDraft() {
  if (!orderReady || editingEntry?.side) return false;
  const current = selectedRecipe();
  if (!editingEntry && !rules.hasBurgerIngredients(current)) return false;
  const reference = editingEntry ? entryRecipe(editingEntry) : defaults;
  return current.qty !== reference.qty || burgerLine(current) !== burgerLine(reference);
}

function clearAddedDraft(kind, recipe) {
  if (JSON.stringify(recipe) !== JSON.stringify(selectedRecipe(kind))) return;
  if (kind) {
    Object.assign(draft, sideFields(kind, fresh()));
    if (kind === "drink") lastShake.delete(draft);
  } else {
    draft = { ...fresh(), ...allSideFields(draft) };
    clearRecipeParam();
  }
}

async function addPendingSelections(kinds) {
  if (!orderReady || committing || editingEntry) return false;
  if (!kinds.length) return true;
  const selected = kinds.map((kind) => [kind, selectedRecipe(kind)]);
  committing = true;
  $("resumeOrder").hidden = true;
  try {
    const result = await changeCart((snapshot) => {
      const staged = { ...snapshot, entries: snapshot.entries.map((entry) => ({ ...entry })) };
      for (const [kind, recipe] of selected) {
        const outcome = appendSelection(staged, kind, recipe);
        if (outcome !== "added") return outcome;
      }
      Object.assign(snapshot, staged);
      return "added";
    });
    if (result === "quantity") showQuantityLimit();
    if (result === "full") setOrderError("maximum30");
    if (result !== "added") return false;
    for (const [kind, recipe] of selected) clearAddedDraft(kind, recipe);
    render();
    setStatus(...labels("addedToOrder"));
    return true;
  } finally {
    committing = false;
  }
}

// The starting burger looks like part of the order until a burger has been added.
function burgerNotAdded() {
  if (pendingBurgerDraft()) return true;
  return (
    orderReady &&
    !editingEntry &&
    !cart.some((entry) => !entry.side) &&
    rules.hasBurgerIngredients(draft)
  );
}

function pendingItemLabels(burger, sideKinds) {
  const items = [];
  if (burger) {
    const quantity = draft.qty > 1 ? draft.qty + " × " : "";
    items.push(tr(...pendingOrderMessages.burgerItem) + quantity + previewName());
  }
  if (sideKinds.length) {
    const names = sideKinds.map((kind) =>
      localizedSides(selectedRecipe(kind))[0].replace(/^1 × /, ""),
    );
    items.push(tr(...pendingOrderMessages.sidesItem) + names.join(tr(", ", "、", "、")));
  }
  return items;
}

async function readyToShowOrder() {
  const sides = pendingSideKinds();
  const burger = burgerNotAdded();
  if (!burger && !sides.length) return true;

  const editingBurger = Boolean(editingEntry && burger);
  const text = pendingOrderMessages[editingBurger ? "editing" : "notAdded"];
  const canSave = !editingBurger || rules.hasBurgerIngredients(draft);
  const change = editingBurger ? message("saveChanges") : tr(...pendingOrderMessages.addAll);
  const cancel = tr(...pendingOrderMessages.cancel);
  const hasOrder = cart.some(canPrint);
  const decision = await askDecision(
    tr(...text.title),
    tr(...text.description),
    hasOrder ? message("showOrderAsIs") : cancel,
    canSave ? change : undefined,
    false,
    { items: editingBurger ? [] : pendingItemLabels(burger, sides), cancel: hasOrder && cancel },
  );
  if (decision === "keep" && hasOrder) return true;
  if (decision !== "change") {
    ticketShown = false;
    closeWithMotion($("cartDialog"));
    return false;
  }
  if (editingBurger) return (await commitSelection()) && readyToShowOrder();
  const remainingSides = pendingSideKinds();
  return addPendingSelections(burgerNotAdded() ? [undefined, ...remainingSides] : remainingSides);
}

async function commitSelection(kind) {
  if (!orderReady || committing || (editingEntry && editingEntry.side !== kind)) return;
  if (kind ? draft[kind] === sideOptions[kind].none : !rules.hasBurgerIngredients(draft)) return;
  const target = editingEntry,
    recipe = selectedRecipe(kind);
  const now = performance.now();
  if (!target && lastAdd.has(kind) && now - lastAdd.get(kind) < 450) return;
  if (!target) lastAdd.set(kind, now);
  $("resumeOrder").hidden = true;
  committing = true;
  try {
    const result = await changeCart((snapshot) => {
      if (target) {
        const item = snapshot.entries.find((entry) => entry.id === target.id);
        if (!item || JSON.stringify(entryRecipe(item)) !== JSON.stringify(entryRecipe(target)))
          return "conflict";
        const previous = entryRecipe(item);
        const increases =
          !kind && (burgerLine(previous) !== burgerLine(recipe) || recipe.qty > previous.qty);
        if (
          increases &&
          orderedBurgerQuantity(snapshot.entries, recipe, item.id) + recipe.qty > maxItemQuantity
        )
          return "quantity";
        writeEntryRecipe(item, recipe);
        return "saved";
      }
      return appendSelection(snapshot, kind, recipe);
    });
    if (result === "saved") {
      finishEdit();
      render();
      setStatus(...labels("changesSaved"));
      return true;
    }
    if (result === "added") {
      clearAddedDraft(kind, recipe);
      render();
      setStatus(...labels("addedToOrder"));
      return true;
    }
    if (result === "quantity") showQuantityLimit();
    if (result === "full") setOrderError("maximum30");
    if (result === "conflict") setOrderError("thatItemChangedInAnotherTabReopen");
    return false;
  } finally {
    committing = false;
  }
}
previewAdd.onclick = () => commitSelection();
$("quickAdd").onclick = () => commitSelection(editingEntry?.side);
for (const id of ["quickSides", "previewSides", "orderSides"]) {
  $(id).onclick = () => addPendingSelections(pendingSideKinds());
}
$("quickCancel").onclick = cancelEditing;
function cancelEditing() {
  finishEdit();
  render();
  setStatus(...labels("editingCanceled"));
}
cancelEditPreview.onclick = cancelEditing;
$("copyAll").onclick = async () => {
  if ((await readyToShowOrder()) && cart.some(canPrint)) await copy(staffOrderText());
};
$("copyReview").onclick = async () => {
  if (!groupStaffTicket) return copy(staffOrderText());
  try {
    await navigator.clipboard.writeText(groupStaffTicket);
    $("reviewStatus").textContent = "Copied";
  } catch {
    $("reviewStatus").textContent = "Select the ticket text to copy it.";
  }
};
async function clearCart() {
  return changeCart((snapshot) => {
    if (!snapshot.entries.length) return false;
    snapshot.undo = undoRecord("clear", snapshot.entries);
    snapshot.cleared = [];
    snapshot.entries = [];
    return true;
  });
}
$("resumeKeep").onclick = () => {
  $("resumeOrder").hidden = true;
};
$("resumeFresh").onclick = async () => {
  if (
    !(await askStartup(
      message("startFresh"),
      message("startingFreshClearsTheSavedOrderAnd"),
      message("continueLastOrder"),
      message("startFresh"),
      true,
    ))
  )
    return;
  if (cart.length && !(await clearCart())) return;
  finishEdit();
  $("resumeOrder").hidden = true;
  resetSelections();
};
$("clear").onclick = async () => {
  if (
    !(await askStartup(
      message("clearTheOrder"),
      message("youCanUndoFor30SecondsOr"),
      message("keepOrder"),
      message("clearOrder"),
      true,
    ))
  )
    return;
  finishEdit();
  render();
  if (await clearCart()) {
    setStatus(...labels("orderCleared"));
    $("undoClear").focus();
  }
};
async function undoLastAction(kind, focusTarget = $("clear")) {
  const expected = activeUndo();
  if (expected?.kind !== kind) return;
  const result = await changeCart((snapshot) => {
    const action = snapshot.undo;
    if (action?.id !== expected.id || action.expires <= Date.now()) return false;
    const ids = new Set(snapshot.entries.map((entry) => entry.id));
    const removed = action.entries.filter((entry) => !ids.has(entry.id));
    if (
      kind === "remove" &&
      removed.some(
        (entry) =>
          !entry.side &&
          entry.recipe &&
          orderedBurgerQuantity(snapshot.entries, entry.recipe) + cartQuantity(entry) >
            maxItemQuantity,
      )
    )
      return "quantity";
    snapshot.entries.splice(Math.min(action.index, snapshot.entries.length), 0, ...removed);
    snapshot.undo = null;
    return true;
  });
  if (result === "quantity") showQuantityLimit();
  if (result === true) {
    setStatus(...labels("orderRestored"));
    focusTarget.focus({ preventScroll: true });
  }
}
$("undoClear").onclick = () => undoLastAction("clear");
$("undoRemove").onclick = () => undoLastAction("remove");
$("quickUndo").onclick = () => {
  if (activeUndo()) return undoLastAction(activeUndo().kind, $("quickOrder"));
};
const caloriesCheckbox = $("caloriesToggle");
caloriesCheckbox.checked = showCalories;
caloriesCheckbox.onchange = () => {
  showCalories = caloriesCheckbox.checked;
  try {
    localStorage.setItem("milifix-burger-calories", showCalories ? "on" : "off");
  } catch {}
  renderCalories();
};
bindText($("caloriesLabel"), () => message("showEstimatedCalories"));
$("language").onchange = () => {
  languageMode = $("language").value;
  lang = languageMode === "system" ? systemLanguage() : languageMode;
  try {
    localStorage.setItem("milifix-burger-language-v2", languageMode);
  } catch {}
  applyLanguage();
};
window.addEventListener("languagechange", () => {
  if (languageMode === "system") {
    lang = systemLanguage();
    applyLanguage();
  }
});
bindText($("intro"), () => message("unofficialInNOutBurgerOrderingAssistant"));
bindText(document.querySelector(".page-header h1"), () => message("burgerBuilder"));

const licenseLink = document.querySelector('footer a[href="#iconLicense"]');
bindText(licenseLink, () => message("license"));
licenseLink.addEventListener("click", () => {
  $("iconLicense").open = true;
});
if (location.hash === "#iconLicense") $("iconLicense").open = true;
bindText(document.querySelector("#iconLicense summary"), () => message("thirdPartyLicense"));
bindText(document.querySelector('footer a[href$="/not-so-secret-menu"]'), () =>
  message("officialNotSoSecretMenu"),
);
const integrationLink = el("a");
integrationLink.href = "/burger-builder/integrations.html";
bindText(integrationLink, () => message("apiMcpIntegrations"));
document.querySelector("#iconLicense").before(el("br"), integrationLink);
localized.push(() => {
  document.title = message("burgerBuilder") + " | Milifix";
  document.querySelector(".stage").setAttribute("aria-label", message("burgerPreview"));
  $("burger").setAttribute("aria-label", message("burgerIngredients"));
  $("expand").setAttribute("aria-label", message("previewThisBurger"));
});
bindWithIcon($("showOrder"), "maximize", () => message("dragToRotateTapToPreviewThis"));
bindText($("namePrivacy"), () => message("namesStayOnThisDeviceAndAre"));
if ("ResizeObserver" in window) {
  new window.ResizeObserver(([entry]) => {
    const height = entry.target.offsetHeight;
    document.documentElement.style.setProperty("--dock-height", height + "px");
  }).observe($("quickActions"));
}

document.addEventListener("focusin", ({ target }) => {
  if (
    !mobileDock.matches ||
    !target.closest("main") ||
    target.closest("#quickActions") ||
    !target.matches(":focus-visible")
  )
    return;
  requestAnimationFrame(() => {
    if (document.activeElement !== target) return;
    const dockTop = $("quickActions").getBoundingClientRect().top;
    const arena = target.matches('input[type="checkbox"], input[type="radio"]')
      ? (target.closest("label") ?? target)
      : target;
    const overlap = arena.getBoundingClientRect().bottom + 8 - dockTop;
    if (overlap > 0) window.scrollBy({ top: overlap, behavior: "instant" });
  });
});

let cartScroll = null;
function restoreCartPanel() {
  if ($("orderCounter").parentElement !== $("cartDialogBody") || $("cartDialog").open) return;
  $("orderCounterAnchor").after($("orderCounter"));
  $("orderCounterAnchor").style.removeProperty("height");
  if (cartScroll) {
    window.scrollTo({ ...cartScroll, behavior: "instant" });
    cartScroll = null;
  }
}
$("quickOrder").onclick = () => {
  cartScroll = { left: window.scrollX, top: window.scrollY };
  const counter = $("orderCounter");
  const style = getComputedStyle(counter);
  const height =
    counter.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
  if (counter.offsetHeight) $("orderCounterAnchor").style.height = height + "px";
  $("cartDialogBody").append(counter);
  $("cartDialog").showModal();
};
$("closeCart").onclick = () => closeWithMotion($("cartDialog"));
$("cartDialog").addEventListener("close", restoreCartPanel);
mobileDock.addEventListener("change", (event) => {
  if (!event.matches) $("cartDialog").close();
});
bindText($("closeCart"), () => message("closeCart"));
bindText($("quickCancel"), () => message("cancelEdit"));
bindText($("resumeTitle"), () => message("savedOrderReady"));
bindText($("resumeKeep"), () => message("continueLastOrder"));
bindText($("resumeFresh"), () => message("startFresh"));

bindWithIcon($("ticketTitle"), "burger", () => message("yourOrder"));
bindText($("ticketLabel"), () => message("englishTextForStaff"));
bindText($("queueTitle"), () => message("orderItems"));
bindText($("emptyOrder"), () => message("yourOrderIsEmpty"));
bindText($("disclaimer"), () => message("independentFanMadeToolNotAffiliatedWith"));
for (const [id, key, label] of [
  ["reset", "refresh", "resetSelection"],
  ["cancelEditPreview", "x", "cancelEdit"],
  ["reviewOrder", "maximize", "showFullOrder"],
  ["copyAll", "copy", "copyOrder"],
  ["clear", "trash", "clearOrder"],
])
  bindWithIcon($(id), key, () => message(label));
bindText($("undoClear"), () => message("undoClear"));
bindText($("undoRemove"), () => message("undoRemoval"));
bindWithIcon($("copyReview"), "copy", () => "Copy order");
bindWithIcon($("closeOrder"), "x", () => "Close");
setupPreviewControls();
applyLanguage();
menuReady = true;
let groupStaffTicket = "";
function renderStaffOrder() {
  const summary = groupStaffTicket ? "" : orderSummary(true);
  $("bigTotals").textContent = summary ? "Total: " + summary : "";
  $("bigTotals").hidden = !summary;
  $("bigQueue").replaceChildren(
    ...(groupStaffTicket || orderText())
      .split("\n\n")
      .filter(Boolean)
      .map((group) => {
        const line = el("div");
        line.className = "staff-line";
        group.split("\n").forEach((text) => {
          const note = text.trimStart().startsWith("•");
          const item = el(note ? "span" : "strong", text.trim());
          item.className = note ? "staff-line-note" : "staff-line-title";
          line.append(item);
        });
        return line;
      }),
  );
}
function showOrder(review = false, sharedTicket = "") {
  groupStaffTicket = sharedTicket;
  const dialog = $("orderDialog"),
    preview = $("bigBurger");
  dialog.dataset.view = review ? "order" : "burger";
  preview.toggleAttribute("hidden", review);
  $("bigRatio").hidden = review || baseName() === ratioText("en");
  $("bigMods").hidden = review;
  $("copyReview").hidden = !review;
  $("reviewStatus").textContent = "";
  $("bigQueue").textContent = "";
  $("bigTotals").hidden = true;
  if (review) {
    $("bigName").textContent = "Order";
    $("bigTicket").textContent = "";
    renderStaffOrder();
  } else {
    preview.setAttribute("viewBox", targetViewBox.join(" "));
    preview.replaceChildren(
      ...Array.from($("burger").children)
        .filter((node) => node.dataset.layer && !node.dataset.exiting)
        .map((node) => node.cloneNode(true)),
    );
    paintCamera(preview, targetViewBox, (node) => ({ x: 0, y: Number(node.dataset.y) }));
    updateToast(preview);
    $("bigName").textContent = (draft.qty > 1 ? draft.qty + " × " : "") + name();
    $("bigRatio").textContent = ratioText("en");
    renderMods("bigMods");
    $("bigTicket").textContent = sides(selectedRecipe()).join("\n");
  }
  dialog.showModal();
  if (dialog.requestFullscreen) dialog.requestFullscreen().catch(() => {});
}
$("expand").onclick = () => showOrder();
$("reviewOrder").onclick = async () => {
  if ((await readyToShowOrder()) && cart.some(canPrint)) showOrder(true);
};
$("closeOrder").onclick = () => closeWithMotion($("orderDialog"));
$("orderDialog").addEventListener("close", () => {
  if (document.fullscreenElement === $("orderDialog")) document.exitFullscreen().catch(() => {});
  if ($("orderDialog").dataset.view === "order") {
    ticketShown = true;
    askAfterTicket();
  }
});
// On phones the ticket opens from the order panel. While that is open, the person may still be ordering.
function askAfterTicket() {
  if (!ticketShown || editingEntry || $("cartDialog").open) return;
  ticketShown = false;
  feedback.ask("shown");
}
$("cartDialog").addEventListener("close", askAfterTicket);
const feedback = mountFeedback({ getLanguage: () => lang, closeDialog: closeWithMotion });
localized.push(feedback.render);

function roomItem(recipe, side) {
  const { onions, ...fields } = rules.publicRecipe({ ...recipe, onions: effectiveOnions(recipe) });
  const standard = rules.publicRecipe(defaults);
  // Leaving out the defaults keeps a long order within the request limit.
  const changed = Object.fromEntries(
    Object.entries(fields).filter(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(standard[key]),
    ),
  );
  return side ? { side, recipe: changed } : { recipe: { ...changed, onions } };
}

/** What this person sends to the room. Null means they went back to editing. */
async function roomItems() {
  if (!cart.length) {
    if (rules.hasBurgerIngredients(draft)) return [roomItem(draft)];
    return pendingSideKinds().map((kind) => roomItem(selectedRecipe(kind), kind));
  }
  if (!(await readyToShowOrder())) return null;
  return cart
    .filter((entry) => entryRecipe(entry) && canPrint(entry))
    .map((entry) => roomItem(entryRecipe(entry), entry.side));
}
renderGroupRoom = mountGroupRoom($("groupRoom"), {
  hasOrder: () => cart.length > 0,
  getItems: roomItems,
  onSaved: () => feedback.ask("room"),
  getLanguage: () => lang,
  showTicket: (ticket) => showOrder(true, ticket),
});
if (renderGroupRoom) localized.push(renderGroupRoom);
initializeOrder();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/burger-builder/sw.js").catch(() => {});
