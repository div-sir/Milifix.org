// 神社地圖的純邏輯（篩選、網址狀態、距離、導航連結）。
// 不碰 DOM 與 maplibre，方便單元測試；畫面在 src/scripts/shrine-map-client.ts。

export interface ShrinePoint {
  slug: string;
  nameZh: string;
  nameJa: string;
  city: string;
  cityLabel: string;
  kind: string;
  kindLabel: string;
  area: string;
  whyGo: string;
  highlights: string[];
  note: string | null;
  stayMinutes: [number, number];
  nearestStation: string;
  walkMinutes: number;
  officialUrl: string | null;
  threadsUrl: string | null;
  themes: string[];
  search: string;
  lat: number;
  lng: number;
}

export interface MapRoute {
  id: string;
  title: string;
  cityLabel: string;
  description: string;
  stops: string[];
}

export interface Filters {
  city: string;
  kind: string;
  theme: string;
  query: string;
}

export type MapViewName = 'places' | 'limited' | 'routes';

export interface MapState extends Filters {
  view: MapViewName;
  place: string | null;
  route: string | null;
}

export type FacetKey = 'city' | 'kind' | 'theme';

export const EMPTY_FILTERS: Filters = { city: 'all', kind: 'all', theme: 'all', query: '' };

export const hasFilters = (f: Filters): boolean =>
  f.city !== 'all' || f.kind !== 'all' || f.theme !== 'all' || f.query.trim() !== '';

/** 空白分隔的每個詞都要命中，所以「京都 學業」可以直接搜。 */
export function matches(point: ShrinePoint, f: Filters): boolean {
  if (f.city !== 'all' && point.city !== f.city) return false;
  if (f.kind !== 'all' && point.kind !== f.kind) return false;
  if (f.theme !== 'all' && !point.themes.includes(f.theme)) return false;
  const words = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => point.search.includes(word));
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
  places: string[];
  routes: string[];
}

/** 網址是外部輸入：不認得的值一律當沒有。 */
export function parseState(search: string, hash: string, known: KnownValues): MapState {
  const params = new URLSearchParams(search);
  const pick = (key: string, allowed: string[]): string | null => {
    const value = params.get(key);
    return value !== null && allowed.includes(value) ? value : null;
  };
  const route = pick('route', known.routes);
  return {
    city: pick('city', known.cities) ?? 'all',
    kind: pick('kind', known.kinds) ?? 'all',
    theme: pick('theme', known.themes) ?? 'all',
    query: (params.get('q') ?? '').slice(0, 60),
    place: pick('place', known.places),
    route,
    // #shrine-routes 是改版前的頁內錨點，舊連結仍要能到路線
    view: route || hash === '#shrine-routes' ? 'routes' : ((pick('view', ['limited', 'routes']) ?? 'places') as MapViewName),
  };
}

export function serializeState(s: MapState): string {
  const params = new URLSearchParams();
  if (s.city !== 'all') params.set('city', s.city);
  if (s.kind !== 'all') params.set('kind', s.kind);
  if (s.theme !== 'all') params.set('theme', s.theme);
  if (s.query.trim()) params.set('q', s.query.trim());
  if (s.route) params.set('route', s.route);
  else if (s.view !== 'places') params.set('view', s.view);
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

export function formatKm(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} 公尺`;
  return km < 10 ? `${km.toFixed(1)} 公里` : `${Math.round(km).toLocaleString('en-US')} 公里`;
}

export function nearest(points: ShrinePoint[], from: LatLng): { point: ShrinePoint; km: number }[] {
  return points
    .map((point) => ({ point, km: distanceKm(from, point) }))
    .sort((a, b) => a.km - b.km);
}

const placeQuery = (p: ShrinePoint): string => `${p.nameJa} ${p.cityLabel}`;

/** 一站：從使用者目前位置出發；多站：依序走完。 */
export function directionsUrl(stops: ShrinePoint[]): string {
  const params = new URLSearchParams({ api: '1' });
  if (stops.length > 1) params.set('origin', placeQuery(stops[0]));
  params.set('destination', placeQuery(stops[stops.length - 1]));
  if (stops.length > 2) params.set('waypoints', stops.slice(1, -1).map(placeQuery).join('|'));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
