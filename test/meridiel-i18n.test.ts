import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { addMessages, detectLocale, LOCALES, MESSAGES, translate } from '../public/meridiel/app/i18n.js';
import { TOOL_MESSAGES } from '../public/meridiel/app/i18n-tools.js';

type Table = Record<string, Record<string, string>>;
const core = structuredClone(MESSAGES) as Table;
const tools = TOOL_MESSAGES as Table;
// What the app has once the tools bundle has loaded.
const messages: Table = Object.fromEntries(LOCALES.map((l) => [l, { ...core[l], ...tools[l] }]));
const read = (f: string) => readFile(new URL(`../public/meridiel/app/${f}`, import.meta.url), 'utf8');
const MAIN_FILES = ['app.jsx', 'atlas.jsx', 'components.jsx', 'panels.jsx', 'modals.jsx', 'login.jsx', 'shared.jsx', 'globe.jsx'];
const TOOL_FILES = ['tools.jsx'];
const keysIn = (src: string) => [...src.matchAll(/\bt\("([\w.]+)"/g)].map((m) => m[1]);
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('Meridiel translations', () => {
  it('ships every key in every locale with the same placeholders', () => {
    const keys = Object.keys(messages.en).sort();
    for (const locale of LOCALES) {
      expect(Object.keys(messages[locale]).sort(), locale).toEqual(keys);
      for (const key of keys) {
        expect(messages[locale][key], `${locale} ${key}`).not.toBe('');
        expect(placeholders(messages[locale][key]), `${locale} ${key}`).toEqual(placeholders(messages.en[key]));
      }
    }
  });

  it('only uses <b> markup in strings without placeholders', () => {
    for (const locale of LOCALES) {
      for (const [key, text] of Object.entries(messages[locale])) {
        const tags = text.match(/<\/?([a-z]+)[^>]*>/gi) || [];
        expect(tags.every((tag) => /^<\/?b>$/.test(tag)), `${locale} ${key}`).toBe(true);
        if (tags.length) expect(placeholders(text), `${locale} ${key}`).toEqual([]);
      }
    }
  });

  it('references only keys that exist', async () => {
    const used = new Set((await Promise.all([...MAIN_FILES, ...TOOL_FILES].map(read))).flatMap(keysIn));
    const missing = [...used].filter((key) => !(key in messages.en));
    expect(missing).toEqual([]);
  });

  it('keeps every string the first page load needs in the main bundle', async () => {
    // Strings in i18n-tools.js only exist once the tools bundle has loaded.
    const used = new Set((await Promise.all(MAIN_FILES.map(read))).flatMap(keysIn));
    expect([...used].filter((key) => !(key in core.en))).toEqual([]);
    expect(Object.keys(tools.en).filter((key) => key in core.en)).toEqual([]);
  });

  it('covers the codes the CSV importer reports', async () => {
    const src = await read('csv-import.js');
    const codes = new Set([...src.matchAll(/"((?:err|warn|dup)\.\w+)"/g)].map((m) => m[1]));
    expect(codes.size).toBeGreaterThan(5);
    expect([...codes].filter((code) => !(code in tools.en))).toEqual([]);
  });

  it('merges the tools strings when the tools bundle registers them', () => {
    const key = Object.keys(tools.en)[0];
    addMessages(TOOL_MESSAGES);
    expect(translate('zh-Hant', key)).toBe(tools['zh-Hant'][key]);
  });

  it('fills placeholders and falls back to English', () => {
    addMessages(TOOL_MESSAGES); // import.done ships with the tools bundle
    expect(translate('zh-Hant', 'import.done', { count: 3 })).toBe('已匯入 3 筆航班 ✓');
    expect(translate('xx', 'import.done', { count: 3 })).toBe('Imported 3 flights ✓');
  });

  it('prefers a saved choice, then the browser language', () => {
    const storage = (value: string | null) => ({ getItem: () => value });
    expect(detectLocale(storage('ja'), ['zh-TW'])).toBe('ja');
    expect(detectLocale(storage(null), ['zh-TW', 'en'])).toBe('zh-Hant');
    expect(detectLocale(storage(null), ['fr-FR', 'ja-JP'])).toBe('ja');
    expect(detectLocale(storage(null), ['fr-FR'])).toBe('en');
  });
});
