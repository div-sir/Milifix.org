import { describe, expect, it } from 'vitest';
import { STEP, TALL, WIDE, buildTrack, stepString } from '../src/lib/home-lines';

const sizes: [number, number, typeof WIDE][] = [[1280, 696, WIDE], [1920, 976, WIDE], [2560, 1296, WIDE], [844, 340, WIDE], [390, 740, TALL], [320, 560, TALL]];

describe('首頁路線圖', () => {
  it('每條線都連續、從左邊畫面外進來、離開畫面', () => {
    for (const [width, height, specs] of sizes)
      for (const spec of specs) {
        const track = buildTrack(spec, width, height, height + 240, 18);
        const last = track.x.length - 1;
        expect(track.x[0]).toBeLessThan(0);
        for (let i = 1; i <= last; i++) expect(Math.hypot(track.x[i] - track.x[i - 1], track.y[i] - track.y[i - 1])).toBeLessThanOrEqual(STEP + 0.5);
        if (spec.down === undefined) expect(track.x[last]).toBeGreaterThan(width);
        else expect(track.y[last]).toBeGreaterThan(height + 240);
      }
  });

  it('往下的線會落在資料夾底下', () => {
    for (const [width, height, specs] of sizes)
      for (const spec of specs.filter((s) => s.down !== undefined)) {
        const track = buildTrack(spec, width, height, height + 240, 18);
        const half = (Math.min(width, 1120) - (width > 768 ? 64 : 32)) / 2;
        expect(Math.abs(track.x[track.x.length - 1] - width / 2)).toBeLessThan(half);
      }
  });

  it('撥動後會停下來，不會越晃越大', () => {
    const [offset, speed] = [new Float32Array(120), new Float32Array(120)];
    speed[60] = 9;
    const peakOf = (steps: number) => {
      let peak = 0;
      for (let i = 0; i < steps; i++) peak = Math.max(peak, stepString(offset, speed));
      return peak;
    };
    const first = peakOf(60);
    expect(peakOf(60)).toBeLessThan(first);
    peakOf(600);
    expect(stepString(offset, speed)).toBeLessThan(0.05);
  });
});
