import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIMITED_TYPE_LABELS } from '../src/data/limited-items';
import { CITY_LABELS, KIND_LABELS, LEVEL_LABELS, SHRINES, THEME_LABELS, levelOf } from '../src/data/shrines';
import { shrineContent, shrineText } from '../src/i18n/shrine';
import { translator } from '../src/i18n/shrine/translate';
import uiEn from '../src/i18n/shrine/ui.en.json';
import uiJa from '../src/i18n/shrine/ui.ja.json';
import { fullTimeline } from '../src/lib/festival-list';
import { dateText, eventDescription, toIcs, weekday } from '../src/lib/festivals';
import { japanHolidays } from '../src/lib/holidays';
import { japanToday, periodText } from '../src/lib/limited-items';
import { FEEDBACK_LABELS } from '../src/lib/shrine-feedback.js';

const files = (dir: string): string[] =>
  readdirSync(dir).filter((f) => /shrine/i.test(f) && /\.(astro|ts)$/.test(f)).map((f) => `${dir}/${f}`);
/** 程式裡所有 t('…') 的繁中原文 */
const literals = [
  ...files('src/components'),
  ...files('src/components/pages'),
  ...files('src/scripts'),
  ...['festivals', 'festival-list', 'limited-items', 'shrine-map-state'].map((f) => `src/lib/${f}.ts`),
].flatMap((file) =>
  [...readFileSync(file, 'utf8').matchAll(/\bt\((?:\n\s*)?([^\n]*)/g)].flatMap(([, args]) =>
    [...args.matchAll(/'([^'\n]*[\u0080-\uffff][^'\n]*)'/g)].map((m) => m[1]),
  ),
);
const labels = [
  ...Object.values(CITY_LABELS),
  ...Object.values(KIND_LABELS),
  ...Object.values(LEVEL_LABELS),
  ...Object.values(THEME_LABELS).flatMap((l) => [l, l.split('・')[0]]),
  ...Object.values(LIMITED_TYPE_LABELS),
  ...SHRINES.map((s) => levelOf(s).reason).filter(Boolean),
  ...FEEDBACK_LABELS,
  ...[2026, 2027, 2032].flatMap((year) => [...japanHolidays(year).values()]),
  ...[0, 1, 2, 3, 4, 5, 6].map((d) => weekday(`2027-01-0${d + 1}`)),
];

describe('shrine map translations', () => {
  it.each([['en', uiEn], ['ja', uiJa]] as const)('%s 有每一句介面文字', (_, dict) => {
    expect(literals.length).toBeGreaterThan(150);
    expect([...new Set([...literals, ...labels])].filter((text) => !(text in dict))).toEqual([]);
  });

  it.each([['en', uiEn], ['ja', uiJa]] as const)('%s 的譯文保留所有 {n}', (_, dict) => {
    const slots = (text: string): string => [...new Set(text.match(/\{\d\}/g) ?? [])].sort().join();
    const broken = Object.entries(dict).filter(([zh, text]) => text.split('¦').some((form) => slots(form) !== slots(zh)));
    expect(broken).toEqual([]);
  });

  it('填入參數、選單複數，沒有譯文就顯示原文', () => {
    const t = shrineText('en');
    expect(t('{0} 間', 1)).toBe('1 place');
    expect(t('{0} 間', 4)).toBe('4 places');
    expect(translator('en')('還沒翻的 {0}', 2)).toBe('還沒翻的 2');
  });

  it('日期寫法跟著語言', () => {
    expect(dateText('2027-07-24', '2027-07-25', shrineText('en'))).toBe('Jul 24 (Sat)–Jul 25 (Sun)');
    expect(dateText('2027-07-24', '2027-07-24', shrineText('ja'))).toBe('7/24（土）');
    expect(periodText({ start: '2027-01-05' }, shrineText('en'))).toBe('From Jan 5, while supplies last');
  });

  it('每種語言的地點與日曆項目一樣多，連結指到該語言', () => {
    const today = japanToday();
    const zh = fullTimeline(today).map((e) => e.id).sort();
    for (const lang of ['en', 'ja'] as const) {
      expect(shrineContent(lang).shrines).toHaveLength(SHRINES.length);
      const events = fullTimeline(today, lang);
      expect(events.map((e) => e.id).sort()).toEqual(zh);
      const [event] = events;
      const prefix = lang === 'en' ? '' : '/ja';
      expect(event.url).toBe(`https://milifix.com${prefix}/shrine.map/?place=${event.place}`);
      expect(eventDescription(event, shrineText(lang))).not.toMatch(/日期|介紹：/);
      expect(toIcs([event], today, undefined, shrineText(lang))).toContain(`shrine-map//${lang.toUpperCase()}`);
    }
  });
});
