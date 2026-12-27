import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import {
  EMPTY_FILTERS,
  placeInfoUrl,
  distanceKm,
  facetCount,
  formatKm,
  instagramEmbedUrl,
  instagramHeight,
  matchedItems,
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
  reading: 'こうじんじゃ',
  city: 'tokyo',
  cityLabel: '東京',
  kind: 'shrine',
  kindLabel: '神社',
  level: 'easy',
  levelLabel: '輕鬆',
  levelReason: '',
  area: '淺草',
  whyGo: '',
  highlights: [],
  note: null,
  stayMinutes: [20, 40],
  nearestStation: '淺草站',
  walkMinutes: 5,
  mapQuery: null,
  officialUrl: null,
  threadsUrls: [],
  instagramUrls: [],
  themes: ['love'],
  photo: null,
  photoProhibited: false,
  crest: null,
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
  levels: ['easy', 'medium', 'hard'],
  places: ['a', 'b'],
};
const base: MapState = { ...EMPTY_FILTERS, view: 'places', place: null };

describe('shrine map filters', () => {
  it('requires every search word to match', () => {
    expect(matches(b, { ...EMPTY_FILTERS, query: '京都 學業' })).toBe(true);
    expect(matches(b, { ...EMPTY_FILTERS, query: '京都 戀愛' })).toBe(false);
  });

  it('finds a place through its omamori and limited goods', () => {
    const shop = point({
      items: [
        { typeLabel: '御守', name: '學業守', text: '御守 學業守 考試合格' },
        { typeLabel: '限定御朱印', name: '羊年御朱印', text: '限定御朱印 羊年御朱印' },
      ],
    });
    const search = (query: string) => matchedItems(shop, query).map((i) => i.name);
    expect(search('東京 學業守')).toEqual(['學業守']);
    expect(search('限定')).toEqual(['羊年御朱印']);
    // 地點本身命中時不必列品項；分屬兩項的詞不算同一項
    expect(search('淺草')).toEqual([]);
    expect(search('')).toEqual([]);
    expect(matches(shop, { ...EMPTY_FILTERS, query: '羊年' })).toBe(true);
    expect(matches(shop, { ...EMPTY_FILTERS, query: '羊年 考試' })).toBe(false);
    expect(matches(shop, { ...EMPTY_FILTERS, query: '羊年', city: 'kyoto' })).toBe(false);
  });

  it('filters by difficulty', () => {
    expect(matches(a, { ...EMPTY_FILTERS, level: 'easy' })).toBe(true);
    expect(matches(a, { ...EMPTY_FILTERS, level: 'hard' })).toBe(false);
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
    const state: MapState = { ...base, city: 'kyoto', theme: 'study', level: 'hard', query: '乙 寺', place: 'b' };
    expect(parseState(serializeState(state), known)).toEqual(state);
    const onLimited: MapState = { ...base, view: 'limited', place: 'a' };
    expect(parseState(serializeState(onLimited), known)).toEqual(onLimited);
    expect(serializeState(base)).toBe('');
  });

  it('ignores unknown values, including links to the removed routes tab', () => {
    expect(parseState('?city=nagoya&place=nope&route=x&theme=__proto__', known)).toEqual(base);
    expect(parseState('?view=routes&route=r1', known)).toEqual(base);
  });
});

describe('shrine map distance and Google Maps link', () => {
  it('measures and formats distances', () => {
    const tokyoToKyoto = distanceKm({ lat: 35.6812, lng: 139.7671 }, { lat: 34.9858, lng: 135.7588 });
    expect(tokyoToKyoto).toBeGreaterThan(360);
    expect(tokyoToKyoto).toBeLessThan(380);
    expect(formatKm(0.32)).toBe('300 公尺');
    expect(formatKm(1.24)).toBe('1.2 公里');
    expect(formatKm(2100.4)).toBe('2,100 公里');
    expect(nearest([a, b], { lat: 35, lng: 135.7 })[0].point.slug).toBe('b');
  });

  it('opens the place details on Google Maps, not navigation', () => {
    const url = new URL(placeInfoUrl(a));
    expect(url.pathname).toBe('/maps/search/');
    expect(url.searchParams.get('query')).toBe('甲神社 東京');
    expect(new URL(placeInfoUrl({ ...a, mapQuery: '甲神社 一丁目' })).searchParams.get('query')).toBe('甲神社 一丁目');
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

it('sends old per-shrine pages to the map without catching the etiquette and festival pages', async () => {
  const { redirects } = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8')) as {
    redirects: { source: string; destination: string }[];
  };
  const slugRules = redirects.filter((r) => r.source.includes('shrine-map/:slug'));
  expect(slugRules).toHaveLength(4);
  for (const rule of slugRules) {
    expect(rule.destination).toBe('/zh/shrine-map/?place=:slug');
    const pattern = new RegExp(`^${rule.source.replace(/:slug(\(.*\))/, '$1')}$`);
    const prefix = rule.source.split('/:slug')[0];
    const slash = rule.source.endsWith('/') ? '/' : '';
    expect(pattern.test(`${prefix}/kiyomizudera${slash}`), rule.source).toBe(true);
    for (const page of ['etiquette', 'festivals']) {
      expect(pattern.test(`${prefix}/${page}${slash}`), rule.source).toBe(false);
    }
  }
});

describe('Instagram embeds', () => {
  it('turns post and reel links into the embed page, and nothing else', () => {
    expect(instagramEmbedUrl('https://www.instagram.com/p/DXF3uwFk2BQ/')).toBe('https://www.instagram.com/p/DXF3uwFk2BQ/embed/');
    expect(instagramEmbedUrl('https://www.instagram.com/reel/DSaK0-fCUsy/?igsh=abc')).toBe('https://www.instagram.com/reel/DSaK0-fCUsy/embed/');
    expect(instagramEmbedUrl('https://www.instagram.com/some_account/')).toBeNull();
    expect(instagramEmbedUrl('https://evil.example/p/DXF3uwFk2BQ/')).toBeNull();
  });

  it('only takes a sane height from the embed page', () => {
    const measure = (height: unknown): string => JSON.stringify({ type: 'MEASURE', details: { height } });
    expect(instagramHeight(measure(712.4))).toBe(713);
    expect(instagramHeight(measure(99999))).toBeNull();
    expect(instagramHeight(measure('x'))).toBeNull();
    expect(instagramHeight(JSON.stringify({ type: 'LOADING' }))).toBeNull();
    expect(instagramHeight('null')).toBeNull();
    expect(instagramHeight('not json')).toBeNull();
    expect(instagramHeight({ type: 'MEASURE' })).toBeNull();
  });
});
