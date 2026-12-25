import { describe, expect, it } from 'vitest';
import { RECOMMENDED, SHRINES, SHRINE_ROUTES, THEME_LABELS, shrineBySlug } from '../src/data/shrines';
import type { ShrineCity } from '../src/data/shrines';

// 各城市的粗略經緯度範圍，抓「座標填錯城市」等級的錯誤。
const CITY_BOUNDS: Record<ShrineCity, { lat: [number, number]; lng: [number, number] }> = {
  tokyo: { lat: [35.5, 35.85], lng: [139.55, 139.95] },
  kyoto: { lat: [34.85, 35.2], lng: [135.55, 135.9] },
  osaka: { lat: [34.5, 34.8], lng: [135.4, 135.75] },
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
      if (s.officialUrl) expect(s.officialUrl, s.slug).toMatch(/^https:\/\//);
    }
  });

  it('routes only reference existing shrines in the same city', () => {
    for (const route of SHRINE_ROUTES) {
      expect(route.stops.length, route.id).toBeGreaterThanOrEqual(2);
      for (const slug of route.stops) {
        const stop = shrineBySlug(slug);
        expect(stop, `${route.id}:${slug}`).toBeTruthy();
        expect(stop?.city, `${route.id}:${slug}`).toBe(route.city);
      }
    }
  });
});
