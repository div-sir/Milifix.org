import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import {
  EMPTY_FILTERS,
  directionsUrl,
  distanceKm,
  facetCount,
  formatKm,
  matches,
  nearest,
  parseState,
  serializeState,
} from '../src/lib/shrine-map-state';
import type { KnownValues, MapState, ShrinePoint } from '../src/lib/shrine-map-state';

const point = (over: Partial<ShrinePoint>): ShrinePoint => ({
  slug: 'a',
  nameZh: '甲神社',
  nameJa: '甲神社',
  city: 'tokyo',
  cityLabel: '東京',
  kind: 'shrine',
  kindLabel: '神社',
  area: '淺草',
  whyGo: '',
  highlights: [],
  note: null,
  stayMinutes: [20, 40],
  nearestStation: '淺草站',
  walkMinutes: 5,
  officialUrl: null,
  threadsUrl: null,
  themes: ['love'],
  search: '甲神社 東京 淺草站 戀愛・結緣',
  lat: 35.7,
  lng: 139.8,
  ...over,
});
const a = point({});
const b = point({ slug: 'b', nameJa: '乙寺', city: 'kyoto', cityLabel: '京都', kind: 'temple', themes: ['study'], search: '乙寺 京都 學業・合格', lat: 35, lng: 135.77 });

const known: KnownValues = {
  cities: ['tokyo', 'kyoto'],
  kinds: ['shrine', 'temple'],
  themes: ['love', 'study'],
  places: ['a', 'b'],
  routes: ['r1'],
};
const base: MapState = { ...EMPTY_FILTERS, view: 'places', place: null, route: null };

describe('shrine map filters', () => {
  it('requires every search word to match', () => {
    expect(matches(b, { ...EMPTY_FILTERS, query: '京都 學業' })).toBe(true);
    expect(matches(b, { ...EMPTY_FILTERS, query: '京都 戀愛' })).toBe(false);
  });

  it('counts what an option would leave, given the other filters', () => {
    const inKyoto = { ...EMPTY_FILTERS, city: 'kyoto' };
    expect(facetCount([a, b], inKyoto, 'theme', 'love')).toBe(0);
    expect(facetCount([a, b], inKyoto, 'theme', 'study')).toBe(1);
    expect(facetCount([a, b], inKyoto, 'city', 'tokyo')).toBe(1);
  });
});

describe('shrine map URL state', () => {
  it('round-trips', () => {
    const state: MapState = { ...base, city: 'kyoto', theme: 'study', query: '乙 寺', place: 'b' };
    expect(parseState(serializeState(state), '', known)).toEqual(state);
    const onRoute: MapState = { ...base, view: 'routes', route: 'r1', place: 'a' };
    expect(parseState(serializeState(onRoute), '', known)).toEqual(onRoute);
    const onLimited: MapState = { ...base, view: 'limited', place: 'a' };
    expect(parseState(serializeState(onLimited), '', known)).toEqual(onLimited);
    expect(serializeState(base)).toBe('');
  });

  it('ignores unknown values and keeps the old #shrine-routes anchor working', () => {
    expect(parseState('?city=nagoya&place=nope&route=x&theme=__proto__', '', known)).toEqual(base);
    expect(parseState('', '#shrine-routes', known).view).toBe('routes');
  });
});

describe('shrine map distance and directions', () => {
  it('measures and formats distances', () => {
    const tokyoToKyoto = distanceKm({ lat: 35.6812, lng: 139.7671 }, { lat: 34.9858, lng: 135.7588 });
    expect(tokyoToKyoto).toBeGreaterThan(360);
    expect(tokyoToKyoto).toBeLessThan(380);
    expect(formatKm(0.32)).toBe('300 公尺');
    expect(formatKm(1.24)).toBe('1.2 公里');
    expect(formatKm(2100.4)).toBe('2,100 公里');
    expect(nearest([a, b], { lat: 35, lng: 135.7 })[0].point.slug).toBe('b');
  });

  it('starts single trips from the user and routes from the first stop', () => {
    const one = new URL(directionsUrl([a])).searchParams;
    expect(one.get('origin')).toBeNull();
    expect(one.get('destination')).toBe('甲神社 東京');
    const many = new URL(directionsUrl([a, b, a])).searchParams;
    expect(many.get('origin')).toBe('甲神社 東京');
    expect(many.get('waypoints')).toBe('乙寺 京都');
  });
});

it('allows geolocation on the shrine map only, otherwise 離我最近 is dead on production', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8')) as {
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };
  const policy = (source: string): string | undefined =>
    config.headers.find((h) => h.source === source)?.headers.find((h) => h.key === 'Permissions-Policy')?.value;
  expect(policy('/(.*)')).toContain('geolocation=()');
  for (const source of ['/shrine-map', '/shrine-map/(.*)', '/zh/shrine-map', '/zh/shrine-map/(.*)']) {
    expect(policy(source), source).toContain('geolocation=(self)');
  }
});
