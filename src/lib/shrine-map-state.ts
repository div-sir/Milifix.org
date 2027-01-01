// 神社地圖的純邏輯（篩選、網址狀態、距離、Google 地圖連結）。
// 不碰 DOM 與 maplibre，方便單元測試；畫面在 src/scripts/shrine-map-client.ts。

import { zhText } from '../i18n/shrine/translate';
import type { Translate } from '../i18n/shrine/translate';
import type { Shrine } from '../data/shrines';

/** 照片來自 Wikimedia Commons；作者與授權必須顯示。 */
export interface ShrinePhoto {
  author: string;
  license: string;
  licenseUrl: string | null;
  source: string;
}

export const shrinePhoto = (slug: string): string => `/shrine-map/photos/${slug}.webp`;
export const shrineThumb = (slug: string): string => `/shrine-map/photos/thumb/${slug}.webp`;

export const omamoriPhoto = (id: string): string => `/shrine-map/photos/omamori/${id}.webp`;

/** 限定品自己的照片（640×480） */
export const limitedPhoto = (id: string): string => `/shrine-map/photos/limited/${id}.webp`;

/** 參拜步驟的插圖 */
export const etiquetteImage = (name: string): string => `/shrine-map/etiquette/${name}.svg`;

export const shrineCrest = (slug: string): string => `/shrine-map/crests/${slug}.webp`;

export interface SearchItem {
  typeLabel: string;
  name: string;
  /** 小寫、合併好的搜尋文字 */
  text: string;
}

export interface ShrinePoint {
  slug: string;
  /** 顯示用的名稱（目前的語言） */
  nameZh: string;
  nameJa: string;
  reading: string;
  city: string;
  cityLabel: string;
  kind: string;
  kindLabel: string;
  level: string;
  levelLabel: string;
  levelReason: string;
  area: string;
  whyGo: string;
  highlights: string[];
  note: string | null;
  photoProhibited: boolean;
  claps?: Shrine['claps'];
  stayMinutes: [number, number];
  nearestStation: string;
  walkFrom?: string;
  walkMinutes: number;
  mapQuery: string | null;
  officialUrl: string | null;
  threadsUrls: string[];
  instagramUrls: string[];
  contributions?: Shrine['contributions'];
  themes: string[];
  photo: ShrinePhoto | null;
  /** 紋章浮水印；圖還沒抓到時為 null */
  crest: (ShrinePhoto & { name: string }) | null;
  search: string;
  /** 可搜尋的御守與限定品；瀏覽器端填入，過期的不算 */
  items?: SearchItem[];
  lat: number;
  lng: number;
}

export interface Filters {
  city: string;
  kind: string;
  theme: string;
  level: string;
  query: string;
}

export type MapViewName = 'places' | 'limited';

export interface MapState extends Filters {
  view: MapViewName;
  place: string | null;
}

export type FacetKey = 'city' | 'kind' | 'theme' | 'level';

export const EMPTY_FILTERS: Filters = { city: 'all', kind: 'all', theme: 'all', level: 'all', query: '' };

export const hasFilters = (f: Filters): boolean =>
  f.city !== 'all' || f.kind !== 'all' || f.theme !== 'all' || f.level !== 'all' || f.query.trim() !== '';

const wordsOf = (query: string): string[] => query.toLowerCase().split(/\s+/).filter(Boolean);

/** 這間有哪些御守／限定品符合搜尋；「京都 學業守」的「京都」由地點本身命中即可。 */
export function matchedItems(point: ShrinePoint, query: string): SearchItem[] {
  const words = wordsOf(query);
  return (point.items ?? []).filter(
    ({ text }) =>
      words.some((word) => text.includes(word)) &&
      words.every((word) => text.includes(word) || point.search.includes(word)),
  );
}

/** 空白分隔的每個詞都要命中，所以「京都 學業」可以直接搜。 */
export function matches(point: ShrinePoint, f: Filters): boolean {
  if (f.city !== 'all' && point.city !== f.city) return false;
  if (f.kind !== 'all' && point.kind !== f.kind) return false;
  if (f.theme !== 'all' && !point.themes.includes(f.theme)) return false;
  if (f.level !== 'all' && point.level !== f.level) return false;
  return wordsOf(f.query).every((word) => point.search.includes(word)) || matchedItems(point, f.query).length > 0;
}

/** 「如果改點這個選項，會剩幾間」：其他條件不變，只換這一項。 */
export function facetCount(points: ShrinePoint[], f: Filters, key: FacetKey, value: string): number {
  const next = { ...f, [key]: value };
  return points.filter((p) => matches(p, next)).length;
}

export interface KnownValues {
  cities: string[];
  kinds: string[];
  themes: string[];
  levels: string[];
  places: string[];
}

/** 網址是外部輸入：不認得的值一律當沒有。 */
export function parseState(search: string, known: KnownValues): MapState {
  const params = new URLSearchParams(search);
  const pick = (key: string, allowed: string[]): string | null => {
    const value = params.get(key);
    return value !== null && allowed.includes(value) ? value : null;
  };
  return {
    city: pick('city', known.cities) ?? 'all',
    kind: pick('kind', known.kinds) ?? 'all',
    theme: pick('theme', known.themes) ?? 'all',
    level: pick('level', known.levels) ?? 'all',
    query: (params.get('q') ?? '').slice(0, 60),
    place: pick('place', known.places),
    view: params.get('view') === 'limited' ? 'limited' : 'places',
  };
}

export function serializeState(s: MapState): string {
  const params = new URLSearchParams();
  if (s.city !== 'all') params.set('city', s.city);
  if (s.kind !== 'all') params.set('kind', s.kind);
  if (s.theme !== 'all') params.set('theme', s.theme);
  if (s.level !== 'all') params.set('level', s.level);
  if (s.query.trim()) params.set('q', s.query.trim());
  if (s.view !== 'places') params.set('view', s.view);
  if (s.place) params.set('place', s.place);
  const out = params.toString();
  return out ? `?${out}` : '';
}

export interface LatLng {
  lat: number;
  lng: number;
}

/** 兩點直線距離（公里）。 */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function formatKm(km: number, t: Translate = zhText): string {
  if (km < 1) return t('{0} 公尺', Math.max(50, Math.round((km * 1000) / 50) * 50));
  return t('{0} 公里', km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('en-US'));
}

export function nearest(points: ShrinePoint[], from: LatLng): { point: ShrinePoint; km: number }[] {
  return points
    .map((point) => ({ point, km: distanceKm(from, point) }))
    .sort((a, b) => a.km - b.km);
}

/** Google 地圖的地點詳細資訊（評論、營業時間、照片），不直接開始導航。 */
export function placeInfoUrl(p: ShrinePoint): string {
  const params = new URLSearchParams({ api: '1', query: p.mapQuery ?? `${p.nameJa.replace(/（.*/, '')} ${p.cityLabel}` });
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

/** Instagram 貼文／連續短片網址 → 官方嵌入頁；不是貼文網址就回傳 null。 */
export function instagramEmbedUrl(url: string): string | null {
  const match = /^https:\/\/www\.instagram\.com\/(p|reel)\/([\w-]+)\/?(?:\?.*)?$/.exec(url);
  return match ? `https://www.instagram.com/${match[1]}/${match[2]}/embed/` : null;
}

/** 嵌入頁回報的高度（JSON 字串）；其他訊息或不合理的值回傳 null。 */
export function instagramHeight(data: unknown): number | null {
  if (typeof data !== 'string') return null;
  try {
    const message = JSON.parse(data) as { type?: string; details?: { height?: unknown } } | null;
    const height = message?.type === 'MEASURE' ? Number(message.details?.height) : NaN;
    return height >= 200 && height <= 2000 ? Math.ceil(height) : null;
  } catch {
    return null;
  }
}
