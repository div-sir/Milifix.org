#!/usr/bin/env node
/**
 * 產生神社地圖的鐵路資料 public/shrine-map/rail.json（路線＋車站）。
 *
 *   node scripts/build-shrine-rail.mjs
 *
 * - 車站與所屬路線：public/ekispell 內的 TrainLCD/StationAPI（MIT）。
 * - 軌道線形：OpenFreeMap z14 圖磚（OpenStreetMap，ODbL）。底圖本身要放大到
 *   14 級才有地鐵，所以先抓好、烘焙成靜態檔。
 *
 * 作法：同一條線的車站以最小生成樹相連（能處理支線），每段再沿真實軌道找最短路徑；
 * 找不到合理路徑的段落略過，不畫直線充數。鐵路很少變動，有新線時再重跑即可。
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = path.join(tmpdir(), 'shrine-rail-tiles');
const Z = 14;

/** [西, 南, 東, 北] */
const AREAS = {
  tokyo: [139.6, 35.55, 139.9, 35.8],
  kyoto: [135.67, 34.86, 135.84, 35.13],
  osaka: [135.41, 34.52, 135.68, 34.76],
  kamakura: [139.46, 35.29, 139.58, 35.36],
  nikko: [139.58, 36.71, 139.68, 36.77],
  nagoya: [136.84, 35.09, 137.0, 35.21],
  ise: [136.68, 34.44, 136.82, 34.52],
  nara: [135.77, 34.5, 135.87, 34.71],
  kobe: [135.12, 34.64, 135.23, 34.73],
  hiroshima: [132.28, 34.29, 132.51, 34.42],
  fukuoka: [130.35, 33.5, 130.56, 33.64],
  sapporo: [141.27, 43.0, 141.42, 43.1],
  okinawa: [127.64, 26.18, 127.74, 26.26],
};
const LOOPS = new Set(['11302', '11623']);
/** 與其他線共用軌道的直通運轉與新幹線：只列在車站資訊，不另外畫線。 */
const NOT_DRAWN = new Set(
  '1002 1003 1004 1005 1009 1010 1011 11301 11308 11314 11319 11320 11321 11323 11333 11343 23006 29003 11345'.split(' '),
);
const SUBWAY = /メトロ|Metro|都営|地下鉄/;
/** 各線官方識別色；沒列的用中性色。 */
const COLORS = {
  28001: '#f39700', 28002: '#e60012', 28003: '#9caeb7', 28004: '#00a7db', 28005: '#009944', 28006: '#d7c447',
  28008: '#9b7cb6', 28009: '#00ada9', 28010: '#bb641d', 99301: '#ce045b', 99302: '#ec6e65', 99303: '#006ab8',
  99304: '#6cbb5a', 99610: '#00a650', 99611: '#ed6c00', 99618: '#e5171f', 99619: '#522886', 99620: '#0078ba',
  99621: '#019a66', 99622: '#e44d93', 99623: '#814721', 99624: '#a9cc51', 99625: '#00a0de', 99652: '#ee7b1a',
  11302: '#80c241', 11312: '#f15a22', 11313: '#ffd400', 11332: '#00b2e5', 11326: '#c9252f', 11303: '#ffd400',
  11623: '#e80000', 11625: '#ff1493', 11626: '#ff8c00', 11607: '#00b48d', 11641: '#5a7a9a', 11614: '#7b5aa6',
  11618: '#b5651d', 11602: '#0072bc', 11601: '#0072bc', 11603: '#0072bc',
};

const tileX = (lng) => Math.floor(((lng + 180) / 360) * 2 ** Z);
const tileY = (lat) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** Z);
};
const inside = ([w, s, e, n], [lng, lat]) => lng >= w && lng <= e && lat >= s && lat <= n;

async function loadTile(template, x, y) {
  const file = path.join(cache, `${x}-${y}.pbf`);
  if (existsSync(file)) return readFileSync(file);
  const res = await fetch(template.replace('{z}', Z).replace('{x}', x).replace('{y}', y));
  if (!res.ok) throw new Error(`tile ${x}/${y}: HTTP ${res.status}`);
  const body = Buffer.from(await res.arrayBuffer());
  writeFileSync(file, body);
  return body;
}

/** 軌道取樣成 15 公尺一點的圖；相鄰圖磚或道岔靠格點鄰近相接。 */
class Tracks {
  constructor(lat0) {
    this.kx = 111320 * Math.cos((lat0 * Math.PI) / 180);
    this.ky = 110950;
    this.xs = [];
    this.ys = [];
    this.links = [];
    this.kind = [];
    this.grid = new Map();
  }
  cell(x, y) {
    return `${Math.floor(x / 25)},${Math.floor(y / 25)}`;
  }
  add(line, kind) {
    let prev = -1;
    const pts = line.map(([lng, lat]) => [lng * this.kx, lat * this.ky]);
    for (let i = 0; i < pts.length; i += 1) {
      const from = pts[Math.max(0, i - 1)];
      const steps = i ? Math.max(1, Math.ceil(Math.hypot(pts[i][0] - from[0], pts[i][1] - from[1]) / 15)) : 1;
      for (let s = 1; s <= steps; s += 1) {
        const x = from[0] + ((pts[i][0] - from[0]) * s) / steps;
        const y = from[1] + ((pts[i][1] - from[1]) * s) / steps;
        const id = this.xs.push(x) - 1;
        this.ys.push(y);
        this.kind.push(kind);
        this.links.push([]);
        if (prev >= 0) {
          this.links[id].push(prev);
          this.links[prev].push(id);
        }
        prev = id;
        const key = this.cell(x, y);
        if (!this.grid.has(key)) this.grid.set(key, []);
        this.grid.get(key).push(id);
      }
    }
  }
  *near(x, y, radius) {
    const r = Math.ceil(radius / 25);
    for (let i = -r; i <= r; i += 1)
      for (let j = -r; j <= r; j += 1)
        for (const id of this.grid.get(this.cell(x + i * 25, y + j * 25)) ?? []) {
          const d = Math.hypot(this.xs[id] - x, this.ys[id] - y);
          if (d <= radius) yield [id, d];
        }
  }
  /** 沿軌道的最短路徑；換軌加權，免得在並行路線間跳來跳去。 */
  route(a, b, kind) {
    const A = [a[0] * this.kx, a[1] * this.ky];
    const B = [b[0] * this.kx, b[1] * this.ky];
    const straight = Math.hypot(A[0] - B[0], A[1] - B[1]);
    const limit = straight * 1.9 + 900;
    const cost = new Map();
    const from = new Map();
    const heap = [];
    const push = (id, c, prev) => {
      if (c >= (cost.get(id) ?? Infinity) || c > limit) return;
      cost.set(id, c);
      from.set(id, prev);
      const f = c + Math.hypot(this.xs[id] - B[0], this.ys[id] - B[1]);
      let i = heap.push([f, id, c]) - 1;
      while (i && heap[(i - 1) >> 1][0] > heap[i][0]) {
        [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]];
        i = (i - 1) >> 1;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ; ) {
          let m = i;
          for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c;
          if (m === i) break;
          [heap[i], heap[m]] = [heap[m], heap[i]];
          i = m;
        }
      }
      return top;
    };
    const wrong = (id) => (kind && this.kind[id] !== kind ? 3 : 1);
    for (const [id, d] of this.near(A[0], A[1], 260)) push(id, d * 2 * wrong(id), -1);
    const goal = new Map([...this.near(B[0], B[1], 260)].map(([id, d]) => [id, d]));
    let best = null;
    while (heap.length) {
      const [f, id, c] = pop();
      if (best && f >= best.c) break;
      if (c > cost.get(id)) continue;
      if (goal.has(id)) {
        const total = c + goal.get(id) * 2 * wrong(id);
        if (!best || total < best.c) best = { c: total, id };
      }
      for (const next of this.links[id])
        push(next, c + Math.hypot(this.xs[id] - this.xs[next], this.ys[id] - this.ys[next]) * wrong(next), id);
      for (const [next, d] of this.near(this.xs[id], this.ys[id], 22)) push(next, c + d * 2.5 * wrong(next) + 4, id);
    }
    if (!best) return null;
    const out = [];
    for (let id = best.id; id >= 0; id = from.get(id)) out.push([this.xs[id], this.ys[id]]);
    return simplify(out.reverse(), 9).map(([x, y]) => [+(x / this.kx).toFixed(5), +(y / this.ky).toFixed(5)]);
  }
}

function simplify(pts, tolerance) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let max = 0;
  let at = 0;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / len;
    if (d > max) [max, at] = [d, i];
  }
  if (max <= tolerance) return [a, b];
  return [...simplify(pts.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(pts.slice(at), tolerance)];
}

/** 最小生成樹；環狀線再補上最後一段。 */
function connect(stops, loop) {
  const dist = (a, b) => Math.hypot((a.at[0] - b.at[0]) * 0.82, a.at[1] - b.at[1]);
  const inTree = [stops[0]];
  const rest = new Set(stops.slice(1));
  const edges = [];
  while (rest.size) {
    let best = null;
    for (const a of inTree) for (const b of rest) if (!best || dist(a, b) < best.d) best = { a, b, d: dist(a, b) };
    edges.push([best.a, best.b]);
    inTree.push(best.b);
    rest.delete(best.b);
  }
  if (loop) {
    const degree = (s) => edges.filter((e) => e.includes(s)).length;
    const ends = stops.filter((s) => degree(s) === 1);
    if (ends.length === 2) edges.push(ends);
  }
  return edges;
}

const json = (file) => JSON.parse(readFileSync(path.join(root, 'public/ekispell', file), 'utf8'));
const lineNames = json('data/stationapi/lines.json');
const { points } = json('coordinates.json');
const rows = readdirSync(path.join(root, 'public/ekispell/data/stationapi'))
  .filter((f) => f.startsWith('pref-'))
  .flatMap((f) => json(`data/stationapi/${f}`));

mkdirSync(cache, { recursive: true });
const { tiles } = await (await fetch('https://tiles.openfreemap.org/planet')).json();
const features = [];
const skipped = [];

for (const box of Object.values(AREAS)) {
  const jobs = [];
  for (let x = tileX(box[0]); x <= tileX(box[2]); x += 1)
    for (let y = tileY(box[3]); y <= tileY(box[1]); y += 1) jobs.push([x, y]);
  const tracks = new Tracks((box[1] + box[3]) / 2);
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let job = jobs.pop(); job; job = jobs.pop()) {
        const layer = new VectorTile(new PbfReader(await loadTile(tiles[0], ...job))).layers.transportation;
        for (let i = 0; i < (layer?.length ?? 0); i += 1) {
          const feature = layer.feature(i);
          const { class: cls, subclass, service } = feature.properties;
          if (service || (cls !== 'rail' && cls !== 'transit')) continue;
          const { geometry } = feature.toGeoJSON(...job, Z);
          for (const line of geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates)
            tracks.add(line, subclass === 'subway' ? 'subway' : 'other');
        }
      }
    }),
  );

  const groups = new Map();
  const byLine = new Map();
  for (const [id, name, , group, members] of rows) {
    const at = points[id] && [points[id][1], points[id][0]];
    if (!at || !inside(box, at)) continue;
    const key = `${group}:${name}`;
    const station = groups.get(key) ?? { name, at: [], lines: new Set() };
    station.at.push(at);
    groups.set(key, station);
    for (const [, line] of members) {
      station.lines.add(line);
      if (!byLine.has(line)) byLine.set(line, []);
      byLine.get(line).push({ name, at });
    }
  }
  for (const [line, stops] of byLine) {
    if (NOT_DRAWN.has(line) || stops.length < 2) continue;
    const name = lineNames[line][0];
    const subway = SUBWAY.test(name);
    const parts = [];
    for (const [a, b] of connect(stops, LOOPS.has(line))) {
      const track = tracks.route(a.at, b.at, subway ? 'subway' : 'other');
      if (track) parts.push(track);
      else skipped.push(`${name} ${a.name}–${b.name}`);
    }
    if (parts.length)
      features.push({
        type: 'Feature',
        properties: { t: 'line', name, color: COLORS[line] ?? '#8a8f98', subway: subway ? 1 : 0 },
        geometry: { type: 'MultiLineString', coordinates: parts },
      });
  }
  for (const { name, at, lines } of groups.values()) {
    const mean = (i) => +(at.reduce((sum, p) => sum + p[i], 0) / at.length).toFixed(5);
    features.push({
      type: 'Feature',
      properties: { t: 'station', name, lines: [...lines].map((l) => lineNames[l][0]).join('、'), n: lines.size },
      geometry: { type: 'Point', coordinates: [mean(0), mean(1)] },
    });
  }
}

const out = path.join(root, 'public/shrine-map/rail.json');
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ type: 'FeatureCollection', features }));
const count = (t) => features.filter((f) => f.properties.t === t).length;
console.log(`${count('line')} 條路線、${count('station')} 個車站；略過 ${skipped.length} 段\n${skipped.join('\n')}`);
