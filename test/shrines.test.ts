import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RECOMMENDED, SHRINES, THEME_LABELS, levelOf, shrineBySlug } from '../src/data/shrines';
import type { ShrineCity } from '../src/data/shrines';
import photos from '../src/data/shrine-photos.json';
import crestCredits from '../src/data/shrine-crest-credits.json';
import { SHRINE_CRESTS } from '../src/data/shrine-crests';
import { instagramEmbedUrl, shrineCrest } from '../src/lib/shrine-map-state';

// 各城市的粗略經緯度範圍，抓「座標填錯城市」等級的錯誤。
const CITY_BOUNDS: Record<ShrineCity, { lat: [number, number]; lng: [number, number] }> = {
  tokyo: { lat: [35.45, 35.96], lng: [139.35, 139.95] },
  kyoto: { lat: [34.85, 35.2], lng: [135.55, 135.9] },
  osaka: { lat: [34.5, 34.9], lng: [135.4, 135.75] },
  kamakura: { lat: [35.25, 35.36], lng: [139.45, 139.6] },
  nikko: { lat: [36.7, 36.8], lng: [139.4, 139.7] },
  nagoya: { lat: [35.05, 35.35], lng: [136.75, 137.05] },
  ise: { lat: [34.3, 34.55], lng: [136.65, 136.85] },
  nara: { lat: [34.45, 34.75], lng: [135.7, 135.95] },
  kobe: { lat: [34.62, 34.8], lng: [135.05, 135.4] },
  hiroshima: { lat: [34.25, 34.45], lng: [132.25, 132.55] },
  fukuoka: { lat: [33.15, 33.85], lng: [130.3, 130.65] },
  sapporo: { lat: [42.95, 43.15], lng: [141.2, 141.5] },
  okinawa: { lat: [26.1, 26.4], lng: [127.6, 127.85] },
  tohoku: { lat: [37.5, 41.5], lng: [139.5, 142.0] },
  hokkaido: { lat: [41.3, 45.6], lng: [139.3, 145.9] },
  shikoku: { lat: [33.3, 34.3], lng: [132.0, 134.8] },
  chubu: { lat: [34.9, 37.0], lng: [136.7, 139.0] },
  hokuriku: { lat: [35.4, 37.1], lng: [135.9, 137.5] },
  chugoku: { lat: [33.8, 35.6], lng: [130.8, 134.0] },
  shiga: { lat: [34.79, 35.71], lng: [135.75, 136.47] },
  nagasaki: { lat: [32.54, 33.4], lng: [129.55, 130.38] },
  saga: { lat: [32.94, 33.62], lng: [129.73, 130.55] },
  oita: { lat: [32.7, 33.75], lng: [130.82, 132.1] },
  ibaraki: { lat: [35.74, 36.96], lng: [139.68, 140.88] },
  gifu: { lat: [35.13, 36.47], lng: [136.27, 137.67] },
  wakayama: { lat: [33.42, 34.4], lng: [135.0, 136.02] },
  niigata: { lat: [36.72, 38.56], lng: [137.63, 139.92] },
  gunma: { lat: [35.98, 37.06], lng: [138.38, 139.68] },
  'minami-kyushu': { lat: [31.4, 33.2], lng: [130.3, 131.8] },
  saitama: { lat: [35.85, 36.15], lng: [138.85, 139.85] },
  chiba: { lat: [34.85, 36.0], lng: [139.75, 140.6] },
  shizuoka: { lat: [34.8, 35.15], lng: [137.6, 139.1] },
  'kita-kyushu': { lat: [32.7, 33.7], lng: [129.8, 131.45] },
};

describe('shrines data', () => {
  // 不鎖定總數：新增地點是日常工作，不該每次都要改測試。
  it('covers every city with both a usable list and a curated start', () => {
    for (const city of Object.keys(CITY_BOUNDS)) {
      expect(SHRINES.some((s) => s.city === city), city).toBe(true);
    }
    expect(new Set(RECOMMENDED).size).toBe(RECOMMENDED.length);
    for (const slug of RECOMMENDED) expect(shrineBySlug(slug), slug).toBeTruthy();
  });

  it('keeps list copy short and slugs URL-safe', () => {
    for (const s of SHRINES) {
      expect(s.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect([...s.whyGo].length, `${s.slug} whyGo`).toBeLessThanOrEqual(36);
    }
  });

  it('has unique slugs', () => {
    const slugs = SHRINES.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('keeps every coordinate inside its city bounds', () => {
    for (const s of SHRINES) {
      const b = CITY_BOUNDS[s.city];
      expect(s.lat, s.slug).toBeGreaterThanOrEqual(b.lat[0]);
      expect(s.lat, s.slug).toBeLessThanOrEqual(b.lat[1]);
      expect(s.lng, s.slug).toBeGreaterThanOrEqual(b.lng[0]);
      expect(s.lng, s.slug).toBeLessThanOrEqual(b.lng[1]);
    }
  });

  it('only uses known themes and sane stay/walk values', () => {
    for (const s of SHRINES) {
      expect(s.themes.length, s.slug).toBeGreaterThan(0);
      for (const t of s.themes) expect(THEME_LABELS[t], `${s.slug}:${t}`).toBeTruthy();
      expect(s.stayMinutes[0], s.slug).toBeGreaterThan(0);
      expect(s.stayMinutes[1], s.slug).toBeGreaterThanOrEqual(s.stayMinutes[0]);
      expect(s.walkMinutes, s.slug).toBeGreaterThan(0);
      expect(s.highlights.length, s.slug).toBeGreaterThanOrEqual(2);
      for (const url of [s.threadsUrl ?? []].flat()) expect(url, s.slug).toMatch(/^https:\/\/www\.threads\.(com|net)\/@[^/]+\/post\//);
      for (const url of [s.instagramUrl ?? []].flat()) expect(instagramEmbedUrl(url), `${s.slug}: ${url}`).toBeTruthy();
      if (s.officialUrl) expect(s.officialUrl, s.slug).toMatch(/^https:\/\//);
    }
  });

  it('publishes only non-empty contributions with local, described photos', () => {
    for (const shrine of SHRINES) {
      for (const post of shrine.contributions ?? []) {
        expect(post.lang.trim(), shrine.slug).toBeTruthy();
        expect(post.text?.trim() || post.photos?.length, shrine.slug).toBeTruthy();
        for (const { file, alt } of post.photos ?? []) {
          expect(file).toMatch(/^[a-zA-Z0-9_-]+\.webp$/);
          expect(alt.trim(), file).toBeTruthy();
          expect(existsSync(`public/shrine-map/contributions/${file}`), file).toBe(true);
        }
      }
    }
  });

  it('credits every photo and ships both sizes', () => {
    for (const [slug, photo] of Object.entries(photos)) {
      expect(shrineBySlug(slug), slug).toBeTruthy();
      expect(photo.author, slug).toBeTruthy();
      expect(photo.license, slug).toBeTruthy();
      expect(photo.source, slug).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      for (const size of ['', 'thumb/'])
        expect(existsSync(`public/shrine-map/photos/${size}${slug}.webp`), `${size}${slug}`).toBe(true);
    }
  });
});

describe('visit difficulty', () => {
  const level = (slug: string) => levelOf(shrineBySlug(slug)!).level;

  it('follows transport, walking time and climbing', () => {
    expect(level('sensoji')).toBe('easy');
    expect(level('heian-jingu')).toBe('medium');
    expect(level('kinkakuji')).toBe('medium');
    expect(level('itsukushima-jinja')).toBe('hard');
    expect(level('fushimi-inari')).toBe('hard');
  });
});

it('crests belong to real places, exist on disk and are credited', () => {
  for (const slug of Object.keys(SHRINE_CRESTS)) expect(shrineBySlug(slug), slug).toBeTruthy();
  for (const [slug, { author, license }] of Object.entries(crestCredits as Record<string, { author: string; license: string }>)) {
    expect(SHRINE_CRESTS[slug], slug).toBeTruthy();
    expect(existsSync(`public${shrineCrest(slug)}`), slug).toBe(true);
    expect(author && license, slug).toBeTruthy();
  }
});
