/**
 * Lumiveil 官網的示範城市（虛構，不對應任何真實住址）。
 * 街道是一張被輕微扭曲的格線：路口用 [u, v] 表示，畫圖、路線與小遊戲都用同一套座標。
 */
export type Node = readonly [u: number, v: number];
export type Point = readonly [x: number, y: number];

export const CITY = { width: 1600, height: 1000, cols: 28, rows: 22 } as const;
export const RIVER_HALF_WIDTH = 44;

export function nodePoint([u, v]: Node): Point {
  return [
    u * 64 - 100 + 16 * Math.sin(v * 0.55) - (v - 9) * 7,
    v * 54 - 60 + 13 * Math.sin(u * 0.45 + 0.6) + (u - 13) * 5,
  ];
}

const RIVER_KEYS: Point[] = [[1230, -80], [1170, 120], [1010, 320], [870, 500], [760, 740], [690, 1080]];

function smooth(keys: Point[], steps = 14): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, b, c, d] = [keys[Math.max(0, i - 1)], keys[i], keys[i + 1], keys[Math.min(keys.length - 1, i + 2)]];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const at = (k: 0 | 1) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([at(0), at(1)]);
    }
  }
  out.push(keys[keys.length - 1]);
  return out;
}

export const RIVER = smooth(RIVER_KEYS);
export const PARKS = [{ x: 455, y: 300, rx: 118, ry: 84 }, { x: 1300, y: 690, rx: 136, ry: 92 }] as const;

export function riverDistance([x, y]: Point): number {
  let best = Infinity;
  for (const [rx, ry] of RIVER) best = Math.min(best, Math.hypot(rx - x, ry - y));
  return best;
}

export const isAvenue = (axis: 'u' | 'v', line: number) => (axis === 'u' ? line % 5 === 1 : line % 4 === 1);

/** 相鄰路口之間能不能走：小路過不了河，只有大道有橋。 */
export function canWalk(a: Node, b: Node): boolean {
  if (b[0] < 0 || b[1] < 0 || b[0] > CITY.cols || b[1] > CITY.rows) return false;
  const bridge = a[0] === b[0] ? isAvenue('u', a[0]) : isAvenue('v', a[1]);
  if (bridge) return true;
  const [p, q] = [nodePoint(a), nodePoint(b)];
  const mid: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  return [p, mid, q].every((point) => riverDistance(point) > RIVER_HALF_WIDTH + 4);
}

const STEPS: Node[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** 兩個路口之間的最短路線（含起點與終點）；走不到就回傳空陣列。 */
export function findRoute(from: Node, to: Node): Node[] {
  const key = (n: Node) => n[0] * 100 + n[1];
  const previous = new Map<number, Node | null>([[key(from), null]]);
  const queue: Node[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (key(node) === key(to)) {
      const route: Node[] = [];
      for (let n: Node | null = node; n; n = previous.get(key(n)) ?? null) route.unshift(n);
      return route;
    }
    for (const [du, dv] of STEPS) {
      const next: Node = [node[0] + du, node[1] + dv];
      if (previous.has(key(next)) || !canWalk(node, next)) continue;
      previous.set(key(next), node);
      queue.push(next);
    }
  }
  return [];
}

/** 依序經過各個路口的完整路線。 */
export function routeThrough(...stops: Node[]): Point[] {
  const nodes = stops.slice(1).flatMap((stop, i) => findRoute(stops[i], stop).slice(i ? 1 : 0));
  return nodes.map(nodePoint);
}

export const toPath = (points: readonly Point[]) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
