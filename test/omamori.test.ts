import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import photos from '../src/data/omamori-photos.json';
import { OMAMORI } from '../src/data/omamori';
import { shrineBySlug } from '../src/data/shrines';
import { omamoriPhoto } from '../src/lib/shrine-map-state';

describe('omamori data', () => {
  it('points at real places and only states sourced prices', () => {
    expect(new Set(OMAMORI.map((o) => o.id)).size).toBe(OMAMORI.length);
    for (const o of OMAMORI) {
      expect(shrineBySlug(o.place), `${o.id} place`).toBeTruthy();
      expect([...o.wish].length, `${o.id} wish`).toBeLessThanOrEqual(20);
      if (o.priceYen === undefined) continue;
      expect(o.sourceUrl, `${o.id} source`).toMatch(/^https:\/\//);
      expect(o.checkedAt, `${o.id} checkedAt`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('credits every photo', () => {
    for (const [id, photo] of Object.entries(photos as Record<string, { author: string; license: string }>)) {
      expect(OMAMORI.some((o) => o.id === id), id).toBe(true);
      expect(existsSync(`public${omamoriPhoto(id)}`), id).toBe(true);
      expect(photo.author && photo.license, id).toBeTruthy();
    }
  });
});
