/** 首頁背景的路線圖：每條線從左邊進來，沿水平與 45° 走，從右邊或往下離開。 */
export interface LineSpec {
  /** 進場高度（畫面高度的比例）。 */
  y: number;
  /** 同一束路線的第幾條，決定平行間距。 */
  lane?: number;
  /** 依序：走到 x（寬度比例）時，以 45° 轉到高度 y。 */
  moves: [x: number, y: number][];
  /** 有值就轉彎往下，鑽進資料夾底下（資料夾寬度的比例）；沒有則從右邊離開。 */
  down?: number;
}

export interface Track {
  x: Float32Array;
  y: Float32Array;
  /** 單位法線：琴弦往哪個方向彈。 */
  nx: Float32Array;
  ny: Float32Array;
}

/** 資料夾那一欄的最大寬度（px），與 PlatformPage 的 #creators 相同。 */
const COLUMN = 1120;
/** 取樣間距（px）。 */
export const STEP = 10;

export const WIDE: LineSpec[] = [
  { y: 0.15, moves: [[0.2, 0.29], [0.63, 0.9]] },
  { y: 0.15, lane: 1, moves: [[0.2, 0.29], [0.4, 0.87]], down: 0.84 },
  { y: 0.78, moves: [[0.06, 0.92]], down: 0.4 },
  { y: 0.78, lane: -1, moves: [[0.25, 0.17]] },
  { y: 0.78, lane: -2, moves: [[0.25, 0.17], [0.8, 0.33]] },
];

export const TALL: LineSpec[] = [
  { y: 0.12, moves: [[0.12, 0.31]] },
  { y: 0.12, lane: 1, moves: [[0.12, 0.31]] },
  { y: 0.78, moves: [[0.1, 0.9]], down: 0.62 },
  { y: 0.78, lane: -1, moves: [[0.45, 0.88]] },
  { y: 0.33, moves: [[0.08, 0.74]] },
];

export function buildTrack(spec: LineSpec, width: number, height: number, bottom: number, gap: number): Track {
  const lane = (spec.lane ?? 0) * gap;
  let [x, y] = [-60, spec.y * height + lane];
  const corners: [number, number][] = [[x, y]];
  const go = (nextX: number, nextY: number) => {
    corners.push([nextX, nextY]);
    [x, y] = [nextX, nextY];
  };
  for (const [atX, toY] of spec.moves) {
    const target = toY * height + lane;
    // 往下轉的線要提早一點轉、往上的晚一點，斜線段的間距才會跟水平段一樣
    const start = Math.max(x, atX * width - Math.sign(target - y) * lane * 0.414);
    go(start, y);
    go(start + Math.abs(target - y), target);
  }
  if (spec.down !== undefined) {
    go(Math.max(x, width / 2 + (spec.down - 0.5) * Math.min(width, COLUMN) - lane), y);
    go(x, bottom + 60);
  } else go(Math.max(x, width) + 60, y);

  // 等距取樣，再平均幾次把轉角磨圓
  const px: number[] = [];
  const py: number[] = [];
  let carry = 0;
  for (let i = 1; i < corners.length; i++) {
    const [[ax, ay], [bx, by]] = [corners[i - 1], corners[i]];
    const length = Math.hypot(bx - ax, by - ay);
    let at = carry;
    for (; at < length; at += STEP) {
      px.push(ax + ((bx - ax) * at) / length);
      py.push(ay + ((by - ay) * at) / length);
    }
    carry = at - length;
  }
  for (let pass = 0; pass < 14; pass++)
    for (const list of [px, py]) {
      let previous = list[0];
      for (let i = 1; i < list.length - 1; i++) {
        const current = list[i];
        list[i] = (previous + current * 2 + list[i + 1]) / 4;
        previous = current;
      }
    }

  const count = px.length;
  const track: Track = { x: Float32Array.from(px), y: Float32Array.from(py), nx: new Float32Array(count), ny: new Float32Array(count) };
  for (let i = 0; i < count; i++) {
    const [a, b] = [Math.max(0, i - 1), Math.min(count - 1, i + 1)];
    const [dx, dy] = [px[b] - px[a], py[b] - py[a]];
    const length = Math.hypot(dx, dy) || 1;
    track.nx[i] = -dy / length;
    track.ny[i] = dx / length;
  }
  return track;
}

/** 琴弦走一步：每點被左右鄰居拉著，也慢慢回到原位。兩端固定。 */
export function stepString(offset: Float32Array, speed: Float32Array): number {
  let energy = 0;
  for (let i = 1; i < offset.length - 1; i++) {
    speed[i] = (speed[i] + ((offset[i - 1] + offset[i + 1]) / 2 - offset[i]) * 0.5 - offset[i] * 0.012) * 0.965;
  }
  for (let i = 1; i < offset.length - 1; i++) {
    offset[i] += speed[i];
    energy = Math.max(energy, Math.abs(offset[i]), Math.abs(speed[i]));
  }
  return energy;
}
