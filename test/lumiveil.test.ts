import { describe, expect, it } from 'vitest';
import { BADGES, DEMO, EARTH_KM, STAMPS, lumiveilCopy } from '../src/data/lumiveil';
import { canWalk, findRoute, nodePoint, riverDistance, type Node } from '../src/lib/lumiveil-city';
import { pinnedProgress, readProgress, stepAt } from '../src/scripts/lumiveil/scroll';

describe('Lumiveil 示範資料', () => {
  it('各種移動方式加起來等於總距離', () => {
    expect(Object.values(DEMO.modes).reduce((a, b) => a + b, 0)).toBe(DEMO.distanceKm);
    expect((DEMO.distanceKm / EARTH_KM).toFixed(2)).toBe('0.62');
  });

  it('世界旅人的進度與護照的國家數一致', () => {
    expect(BADGES.find((b) => b.id === 'world')?.value).toBe(DEMO.countries);
    expect(STAMPS.map((s) => s.date)).toEqual(STAMPS.map((s) => s.date).sort());
  });

  it('三種語言的欄位與段落數量相同', () => {
    const shape = (value: unknown): unknown =>
      Array.isArray(value) ? value.map(shape)
        : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]).sort())
          : typeof value;
    expect(shape(lumiveilCopy.en)).toEqual(shape(lumiveilCopy.zh));
    expect(shape(lumiveilCopy.ja)).toEqual(shape(lumiveilCopy.zh));
  });
});

describe('Lumiveil 示範街區', () => {
  it('路線每一步都走得通，而且能過橋到河的另一邊', () => {
    const [from, to]: Node[] = [[7, 13], [22, 6]];
    const route = findRoute(from, to);
    expect(route[0]).toEqual(from);
    expect(route.at(-1)).toEqual(to);
    route.slice(1).forEach((node, i) => expect(canWalk(route[i], node)).toBe(true));
  });

  it('遊戲的地標都能在 15 秒內走到', () => {
    for (const goal of [[14, 5], [13, 14], [15, 8], [5, 6]] as Node[]) {
      expect(riverDistance(nodePoint(goal))).toBeGreaterThan(0);
      expect((findRoute([7, 13], goal).length - 1) * 0.21).toBeLessThan(6);
    }
  });
});

describe('Lumiveil 捲動進度', () => {
  it('固定區塊從頂端開始，到底部露出時結束', () => {
    expect(pinnedProgress(100, 3000, 1000)).toBe(0);
    expect(pinnedProgress(-1000, 3000, 1000)).toBe(0.5);
    expect(pinnedProgress(-5000, 3000, 1000)).toBe(1);
    expect(stepAt(1, 5)).toBe(4);
    expect(stepAt(0.41, 5)).toBe(2);
  });

  it('章節底部進到畫面就算讀完', () => {
    expect(readProgress(1000, 2000, 1000)).toBe(0);
    expect(readProgress(-1000, 2000, 1000)).toBe(1);
  });
});
