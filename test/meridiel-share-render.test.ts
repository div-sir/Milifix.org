import { describe, expect, it } from 'vitest';
import {
  FORMATS, circularMeanLng, fitView, greatCircle, layoutFor, prepareScene, project, routeProgress, wrapLng,
} from '../public/meridiel/app/share-render.js';

const TPE = { code: 'TPE', lat: 25.08, lng: 121.23 };
const NRT = { code: 'NRT', lat: 35.77, lng: 140.39 };
const HNL = { code: 'HNL', lat: 21.32, lng: -157.92 };
const LHR = { code: 'LHR', lat: 51.47, lng: -0.45 };

describe('share card geometry', () => {
  it('wraps longitudes and averages them around the antimeridian', () => {
    expect(wrapLng(190)).toBe(-170);
    expect(wrapLng(-190)).toBe(170);
    expect(Math.abs(circularMeanLng([170, -170]))).toBeCloseTo(180, 5);
    expect(circularMeanLng([10, 20])).toBeCloseTo(15, 5);
  });

  it('draws great circles without jumping across the map', () => {
    const pts = greatCircle(NRT, HNL, 32);
    expect(pts).toHaveLength(33);
    expect(pts[0].lat).toBeCloseTo(NRT.lat, 5);
    for (let i = 1; i < pts.length; i++) expect(Math.abs(pts[i].lng - pts[i - 1].lng)).toBeLessThan(20);
    // Tokyo → Honolulu crosses the date line eastwards: unwrapped, not -158
    expect(pts[pts.length - 1].lng).toBeCloseTo(HNL.lng + 360, 3);
    // the great circle bows north of the straight line
    expect(Math.max(...pts.map((p) => p.lat))).toBeGreaterThan(NRT.lat);
  });

  it('fits a view around Pacific routes centred near the date line', () => {
    const view = fitView([TPE, NRT, HNL], 1.4);
    expect(Math.abs(view.center)).toBeGreaterThan(150);
    const rect = { x: 0, y: 0, w: 1400, h: 1000 };
    for (const p of [TPE, NRT, HNL]) {
      const rel = wrapLng(p.lng - view.center) + view.center;
      const [x, y] = project(view, rel, p.lat, rect);
      expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(rect.w);
      expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(rect.h);
    }
  });

  it('shows the whole world when there are no flights', () => {
    expect(fitView([], 2)).toMatchObject({ minX: -180, maxX: 180 });
  });

  it('never zooms out past one world width', () => {
    const view = fitView([TPE, LHR, HNL, { lat: -33.9, lng: 151.2 }], 3);
    expect(view.maxX - view.minX).toBeLessThanOrEqual(360);
  });

  it('prepares routes in date order and skips flights without coordinates', () => {
    const flights = [
      { date: '2025-03-20', from: NRT, to: TPE },
      { date: '2025-03-14', from: TPE, to: NRT },
      { date: '2025-04-01', from: { code: '', lat: NaN, lng: NaN }, to: TPE },
    ];
    const scene = prepareScene(flights, 1.6);
    expect(scene.routes).toHaveLength(2);
    expect(scene.routes[0].fromKey).toBe('TPE');
  });
});

describe('share card layouts and timeline', () => {
  it('keeps every layout box inside its canvas', () => {
    for (const format of Object.keys(FORMATS)) {
      const L = layoutFor(format);
      expect(L.map.y + L.map.h).toBeLessThanOrEqual(L.stats.y);
      expect(L.stats.y + L.stats.h).toBeLessThanOrEqual(L.footer);
      expect(L.footer).toBeLessThan(L.height);
      expect(L.width).toBe(1080);
    }
    expect(FORMATS.story.height / FORMATS.story.width).toBeCloseTo(16 / 9, 3);
    expect(FORMATS.post.height / FORMATS.post.width).toBeCloseTo(5 / 4, 3);
  });

  it('draws routes one after another and finishes before the hold', () => {
    expect(routeProgress(0, 3, 0)).toBe(0);
    expect(routeProgress(0, 3, 0.3)).toBeGreaterThan(routeProgress(2, 3, 0.3));
    for (let i = 0; i < 3; i++) expect(routeProgress(i, 3, 0.8)).toBe(1);
    expect(routeProgress(0, 0, 0.1)).toBe(1);
  });
});

describe('share card map box', () => {
  it('keeps a regional view in the full slot and shrinks a world view to its shape', async () => {
    const { fitRect, viewAspect } = await import('../public/meridiel/app/share-render.js');
    const slot = { x: 72, y: 470, w: 936, h: 760 };
    const regional = fitView([TPE, NRT], slot.w / slot.h);
    expect(fitRect(slot, regional)).toEqual(slot);
    const world = fitView([TPE, LHR, HNL, { lat: 40.64, lng: -73.78 }], slot.w / slot.h);
    expect(world.maxY).toBeLessThanOrEqual(84);
    expect(world.minY).toBeGreaterThanOrEqual(-62);
    const box = fitRect(slot, world);
    expect(box.h).toBeLessThan(slot.h);
    expect(box.y + box.h / 2).toBeCloseTo(slot.y + slot.h / 2, 5);
    expect(box.w / box.h).toBeCloseTo(Math.min(viewAspect(world), slot.w / (slot.h * 0.45)), 5);
  });
});
