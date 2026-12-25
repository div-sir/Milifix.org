import { describe, expect, it } from 'vitest';
import { SHRINES, SHRINE_ROUTES, THEME_LABELS, shrineBySlug } from '../src/data/shrines';
import type { ShrineCity } from '../src/data/shrines';

// 各城市的粗略經緯度範圍，抓「座標填錯城市」等級的錯誤。
const CITY_BOUNDS: Record<ShrineCity, { lat: [number, number]; lng: [number, number] }> = {
  tokyo: { lat: [35.5, 35.85], lng: [139.55, 139.95] },
  kyoto: { lat: [34.85, 35.2], lng: [135.55, 135.9] },
  osaka: { lat: [34.55, 34.8], lng: [135.4, 135.65] },
};

describe('shrines data', () => {
  it('has exactly 48 places: 18 Tokyo, 18 Kyoto, 12 Osaka; 39 shrines, 9 temples', () => {
    expect(SHRINES).toHaveLength(48);
    expect(SHRINES.filter((s) => s.city === 'tokyo')).toHaveLength(18);
    expect(SHRINES.filter((s) => s.city === 'kyoto')).toHaveLength(18);
    expect(SHRINES.filter((s) => s.city === 'osaka')).toHaveLength(12);
    expect(SHRINES.filter((s) => (s.kind ?? 'shrine') === 'shrine')).toHaveLength(39);
    expect(SHRINES.filter((s) => s.kind === 'temple')).toHaveLength(9);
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
