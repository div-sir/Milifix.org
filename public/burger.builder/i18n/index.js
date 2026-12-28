import english from "./en.js";
import traditionalChinese from "./zh.js";
import japanese from "./ja.js";

const locales = { en: english, zh: traditionalChinese, ja: japanese };

export function translate(language, key) {
  return locales[language].messages[key];
}

export function formatMessage(language, key, values) {
  return translate(language, key).replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

export function labels(key) {
  return [translate("en", key), translate("zh", key), translate("ja", key)];
}

export function localizedPhrase(group, value) {
  const key = group + ":" + value;
  if (!Object.hasOwn(english.phrases, key)) return undefined;
  return [traditionalChinese.phrases[key], japanese.phrases[key]];
}
