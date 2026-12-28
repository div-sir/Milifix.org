/*
 * 產生 Lumiveil 頁的底圖：示範城市、點陣世界地圖、東亞地圖、霧的紋理。
 * 改了 src/lib/lumiveil-city.ts 之後執行：npm run build:lumiveil
 */
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import {
  CITY, PARKS, RIVER, RIVER_HALF_WIDTH, isAvenue, nodePoint, riverDistance, toPath,
} from '../src/lib/lumiveil-city.ts';
import { ASIA, WORLD, project } from '../src/lib/lumiveil-world.ts';

const out = (name) => new URL(`../src/assets/lumiveil/${name}`, import.meta.url).pathname;
let seed = 20260412;
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

// ── 城市 ─────────────────────────────────────────────
const inPark = ([x, y]) => PARKS.some((p) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1.12);
const shades = ['#0b1220', '#0e1727', '#111c2f', '#152238'];
const buildings = shades.map(() => '');
let windows = '';
const half = (axis, line) => (isAvenue(axis, line) ? 0.13 : 0.075);
const at = (u, v) => {
  const [u0, v0] = [Math.floor(u), Math.floor(v)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return mix(mix(nodePoint([u0, v0]), nodePoint([u0 + 1, v0]), u - u0), mix(nodePoint([u0, v0 + 1]), nodePoint([u0 + 1, v0 + 1]), u - u0), v - v0);
};
const quad = (u1, v1, u2, v2) => `${toPath([at(u1, v1), at(u2, v1), at(u2, v2), at(u1, v2)])}Z`;
const split = (u1, v1, u2, v2, depth) => {
  const [w, h] = [(u2 - u1) * 64, (v2 - v1) * 54];
  if (depth === 0 || (w < 24 && h < 24) || random() < 0.08) {
    const g = 0.016;
    buildings[Math.floor(random() * shades.length)] += quad(u1 + g, v1 + g, u2 - g, v2 - g);
    if (random() < 0.1) {
      const [x, y] = at(u1 + (u2 - u1) * random(), v1 + (v2 - v1) * random());
      windows += `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
    }
    return;
  }
  const t = 0.35 + random() * 0.3;
  if (w > h) {
    split(u1, v1, u1 + (u2 - u1) * t, v2, depth - 1);
    split(u1 + (u2 - u1) * t, v1, u2, v2, depth - 1);
  } else {
    split(u1, v1, u2, v1 + (v2 - v1) * t, depth - 1);
    split(u1, v1 + (v2 - v1) * t, u2, v2, depth - 1);
  }
};
for (let u = 0; u < CITY.cols; u++)
  for (let v = 0; v < CITY.rows; v++) {
    const box = [u + half('u', u), v + half('v', v), u + 1 - half('u', u + 1), v + 1 - half('v', v + 1)];
    const corners = [at(box[0], box[1]), at(box[2], box[1]), at(box[2], box[3]), at(box[0], box[3])];
    if (corners.some((c) => riverDistance(c) < RIVER_HALF_WIDTH + 12) || corners.every(inPark)) continue;
    split(...box, 3);
  }
let avenues = '';
for (let u = 0; u <= CITY.cols; u++) if (isAvenue('u', u)) avenues += toPath(Array.from({ length: CITY.rows + 1 }, (_, v) => nodePoint([u, v])));
for (let v = 0; v <= CITY.rows; v++) if (isAvenue('v', v)) avenues += toPath(Array.from({ length: CITY.cols + 1 }, (_, u) => nodePoint([u, v])));
let trees = '';
for (const p of PARKS)
  for (let i = 0; i < 130; i++) {
    const [a, r] = [random() * 7, Math.sqrt(random()) * 0.92];
    trees += `M${(p.x + Math.cos(a) * r * p.rx).toFixed(1)} ${(p.y + Math.sin(a) * r * p.ry).toFixed(1)}h0`;
  }
const river = toPath(RIVER);
const city = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1500" viewBox="0 0 ${CITY.width} ${CITY.height}">
<rect width="1600" height="1000" fill="#26405a"/>
<path d="${river}" fill="none" stroke="#143a3a" stroke-width="${RIVER_HALF_WIDTH * 2 + 96}"/>
${shades.map((fill, i) => `<path d="${buildings[i]}" fill="${fill}"/>`).join('')}
${PARKS.map((p) => `<ellipse cx="${p.x}" cy="${p.y}" rx="${p.rx}" ry="${p.ry}" fill="#123634"/>`).join('')}
<path d="${trees}" stroke="#1f5a52" stroke-width="9" stroke-linecap="round" opacity=".75"/>
<g fill="none" stroke-linejoin="round"><path d="${river}" stroke="#35607a" stroke-width="${RIVER_HALF_WIDTH * 2 + 14}"/><path d="${river}" stroke="#0a2136" stroke-width="${RIVER_HALF_WIDTH * 2}"/><path d="${river}" stroke="#103250" stroke-width="${RIVER_HALF_WIDTH}" opacity=".6"/>
<path d="${avenues}" stroke="#35607a" stroke-width="13"/><path d="${avenues}" stroke="#4f8a9c" stroke-width="2.4"/></g>
<path d="${windows}" stroke="#E8C47C" stroke-width="4.4" stroke-linecap="round" opacity=".7"/></svg>`;
await sharp(Buffer.from(city)).webp({ quality: 80 }).toFile(out('city.webp'));

// ── 點陣地圖（Natural Earth 110m，公有領域）─────────────────
const world = JSON.parse(await readFile(new URL('../public/meridiel/data/ne_110m_admin_0_countries.geojson', import.meta.url), 'utf8'));
const polygons = world.features.flatMap(({ geometry: g }) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)).map((rings) => {
  const xs = rings[0].map((p) => p[0]);
  const ys = rings[0].map((p) => p[1]);
  return { rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
});
const inRing = (ring, x, y) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [ring[i], ring[j]];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const isLand = (x, y) =>
  polygons.some(({ rings, box }) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inRing(rings[0], x, y));
async function dots(map, step, size, color, file) {
  let d = '';
  let row = 0;
  for (let lat = map.south + step / 2; lat < map.north; lat += step, row++)
    for (let lon = map.west + (row % 2 ? step : step / 2); lon < map.east; lon += step)
      if (isLand(lon, lat)) {
        const [x, y] = project(map, lon, lat);
        d += `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
      }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${map.width * 1.5}" height="${map.height * 1.5}" viewBox="0 0 ${map.width} ${map.height}"><path d="${d}" stroke="${color}" stroke-width="${size}" stroke-linecap="round"/></svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 82, alphaQuality: 80 }).toFile(out(file));
}
await dots(WORLD, 1.7, 4.8, '#5a74a6', 'world.webp');
await dots(ASIA, 0.62, 10, '#4d6796', 'asia.webp');

// ── 霧：四邊接得起來的雜訊，白色、只有透明度變化 ─────────────────
const N = 512;
const lattice = Array.from({ length: 5 }, (_, o) => Array.from({ length: (4 << o) ** 2 }, random));
const noise = (x, y) =>
  lattice.reduce((sum, grid, o) => {
    const n = 4 << o;
    const [fx, fy] = [(x / N) * n, (y / N) * n];
    const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
    const ease = (t) => t * t * (3 - 2 * t);
    const [tx, ty] = [ease(fx - ix), ease(fy - iy)];
    const g = (a, b) => grid[(b % n) * n + (a % n)];
    const top = g(ix, iy) + (g(ix + 1, iy) - g(ix, iy)) * tx;
    const bottom = g(ix, iy + 1) + (g(ix + 1, iy + 1) - g(ix, iy + 1)) * tx;
    return sum + (top + (bottom - top) * ty) * 0.5 ** (o + 1);
  }, 0);
const mist = Buffer.alloc(N * N * 4);
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    mist[i] = 158; mist[i + 1] = 182; mist[i + 2] = 224;
    mist[i + 3] = Math.max(0, Math.min(255, (noise(x, y) - 0.36) * 620));
  }
await sharp(mist, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 60, alphaQuality: 95 }).toFile(out('mist.webp'));
