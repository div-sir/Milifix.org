// 神社地圖的三語內容，只在建置時使用。原始資料（src/data）維持繁中，這裡換成該語言的版本。
//
// - 介面文字：ui.en.json、ui.ja.json（瀏覽器的程式也會用到，會放進頁面）
// - 地點、御守、祭典等資料：data.en.json、data.ja.json
// 兩邊都以繁中原文為 key。資料沒有譯文時先用日文名稱，再不行就顯示繁中，不影響部署；
// npm run list:shrine-gaps 會列出還沒翻的。
import { FESTIVALS } from '../../data/festivals';
import type { Festival } from '../../data/festivals';
import { LIMITED_ITEMS } from '../../data/limited-items';
import type { LimitedItem } from '../../data/limited-items';
import { OMAMORI } from '../../data/omamori';
import type { Omamori } from '../../data/omamori';
import { SHRINES } from '../../data/shrines';
import type { Shrine } from '../../data/shrines';
import type { Lang } from '../types';
import dataEn from './data.en.json';
import dataJa from './data.ja.json';
import { translator } from './translate';
import type { Dict, Translate } from './translate';
import uiEn from './ui.en.json';
import uiJa from './ui.ja.json';

const UI: Record<Lang, Dict> = { zh: {}, en: uiEn, ja: uiJa };
const DATA: Record<Lang, Dict> = { zh: {}, en: dataEn, ja: dataJa };

export const shrineDict = (lang: Lang): Dict => UI[lang];
export const shrineText = (lang: Lang): Translate => translator(lang, UI[lang]);

export interface ShrineContent {
  /** nameZh 等欄位已經是該語言的文字 */
  shrines: Shrine[];
  bySlug: Map<string, Shrine>;
  limited: LimitedItem[];
  omamori: Omamori[];
  festivals: Festival[];
  /** 紋章名稱等零星文字 */
  data: (text: string, ja?: string) => string;
}

const cache = new Map<Lang, ShrineContent>();

export function shrineContent(lang: Lang): ShrineContent {
  const hit = cache.get(lang);
  if (hit) return hit;
  const data = (text: string, ja?: string): string => (lang === 'zh' ? text : (DATA[lang][text] ?? ja ?? text));
  const shrines = SHRINES.map((s) => ({
    ...s,
    nameZh: data(s.nameZh, s.nameJa),
    area: data(s.area),
    whyGo: data(s.whyGo),
    highlights: s.highlights.map((h) => data(h)),
    nearestStation: data(s.nearestStation),
    walkFrom: s.walkFrom && data(s.walkFrom),
    note: s.note && data(s.note),
  }));
  const content: ShrineContent = {
    shrines,
    bySlug: new Map(shrines.map((s) => [s.slug, s])),
    limited: LIMITED_ITEMS.map((i) => ({ ...i, title: data(i.title), summary: data(i.summary), sourceName: data(i.sourceName) })),
    omamori: OMAMORI.map((o) => ({ ...o, name: data(o.name, o.nameJa), wish: data(o.wish) })),
    festivals: FESTIVALS.map((f) => ({ ...f, title: data(f.title, f.titleJa), summary: data(f.summary), sourceName: data(f.sourceName) })),
    data,
  };
  cache.set(lang, content);
  return content;
}
