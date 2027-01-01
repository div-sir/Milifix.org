#!/usr/bin/env node
/**
 * 產生神社地圖的鐵路資料：public/shrine-map/rail.json（各地路線＋車站）與
 * shinkansen.json（新幹線，拉遠時也看得到，所以另存一個小檔先載入）。
 *
 *   node scripts/build-shrine-rail.mjs
 *
 * - 車站與所屬路線：public/ekispell 內的 TrainLCD/StationAPI（MIT）；識別色取自同一專案的 lines.csv。
 * - 軌道線形：OpenFreeMap 圖磚（OpenStreetMap，ODbL）。底圖本身要放大到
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

/**
 * 要畫的地區。boxes 是 [西, 南, 東, 北]，可以有好幾塊；範圍內的車站都會收。
 * 過半車站在範圍內的線會一路畫到終點，其餘只畫範圍內那段。
 * lines 是要另外整條畫出的線（連到機場、鄰近景點）。
 */
const REGIONS = {
  關東: {
    boxes: [
      [139.4, 35.25, 139.98, 35.92],
      [139.58, 36.71, 139.68, 36.77],
    ],
    lines: ['11301', '11340', '21003', '21009', '23001', '23006'],
  },
  關西: { boxes: [[135.05, 34.38, 135.97, 35.15]] },
  名古屋與伊勢: {
    boxes: [
      [136.7, 35.0, 137.05, 35.25],
      [136.6, 34.4, 136.9, 34.62],
    ],
    lines: ['30007', '30008', '31009', '31010', '31027', '11512'],
  },
  廣島: { boxes: [[132.25, 34.25, 132.55, 34.5]] },
  福岡: { boxes: [[130.25, 33.45, 130.62, 33.85]] },
  札幌: { boxes: [[141.2, 42.95, 141.5, 43.2]], lines: ['11109'] },
  沖繩: { boxes: [[127.64, 26.12, 127.8, 26.33]] },
  東北: { boxes: [[139.7, 38.0, 141.2, 41.0]] },
  北海道: { boxes: [[140.6, 41.7, 144.5, 43.9]] },
  四國: { boxes: [[132.7, 33.5, 134.0, 34.3]] },
  德島與鳴門: { boxes: [[134.46, 34.07, 134.62, 34.19]] },
  中部: { boxes: [[138.0, 35.0, 139.0, 36.85]] },
  北陸: { boxes: [[136.0, 35.55, 137.4, 37.0]] },
  中國: { boxes: [[130.85, 33.9, 133.95, 35.5]] },
  南九州: { boxes: [[130.4, 31.5, 131.75, 33.1]] },
  埼玉: { boxes: [[138.85, 35.85, 139.85, 36.15]] },
  千葉: { boxes: [[139.75, 34.85, 140.6, 36.0]] },
  滋賀: { boxes: [[135.8, 34.9, 136.35, 35.5]] },
  和歌山: { boxes: [[135.1, 33.6, 136.0, 34.35], [135.05, 34.19, 135.28, 34.3], [135.91, 33.61, 136.02, 33.75]] },
  靜岡: { boxes: [[137.6, 34.8, 139.1, 35.15]] },
  茨城: { boxes: [[140.0, 35.9, 140.7, 36.45]] },
  群馬: { boxes: [[138.7, 36.2, 139.25, 36.6]] },
  北九州: { boxes: [[129.8, 32.7, 131.45, 33.7]] },
  大分: { boxes: [[131.35, 33.22, 131.64, 33.56]] },
  新潟: { boxes: [[138.8, 37.66, 139.37, 37.98]] },
  岐阜: { boxes: [[136.49, 35.35, 136.81, 35.46], [137.21, 36.07, 137.28, 36.2]] },
};
/** 新幹線：東海道、山陽、東北、北海道。 */
const SHINKANSEN = { 1002: null, 1003: null, 1004: null, 1011: null };
const LOOPS = new Set(['11302', '11345', '11623']);
/** 完全借用其他線軌道的直通運轉，以及未收錄的新幹線：只列在車站資訊，不另外畫線。 */
const NOT_DRAWN = new Set(
  '1002 1003 1004 1005 1006 1007 1008 1009 1010 1011 1012 11314 11319 11320 11323 11333 11343 29003'.split(' '),
);
/** 與其他線並行很長一段的，先畫在下面。 */
const UNDER = new Set(['11301', '11308', '11321', '23006']);
const SUBWAY = /メトロ|Metro|都営|地下鉄/;
/** 識別色以 StationAPI 為準，這裡只列要改的。 */
const COLORS = { 1002: '#1f6fd1', 1003: '#1f6fd1', 1004: '#2f8f5b', 1011: '#2f8f5b' };

const tileX = (lng, z) => Math.floor(((lng + 180) / 360) * 2 ** z);
const tileY = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};
const inside = ([w, s, e, n], [lng, lat]) => lng >= w && lng <= e && lat >= s && lat <= n;

async function loadTile(template, x, y, z) {
  const file = path.join(cache, `${z === 14 ? '' : `${z}-`}${x}-${y}.pbf`);
  if (existsSync(file)) return readFileSync(file);
  const res = await fetch(template.replace('{z}', z).replace('{x}', x).replace('{y}', y));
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
  route(a, b, kind, tolerance) {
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
    return simplify(out.reverse(), tolerance).map(([x, y]) => [+(x / this.kx).toFixed(5), +(y / this.ky).toFixed(5)]);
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

const csv = await fetch('https://raw.githubusercontent.com/TrainLCD/StationAPI/dev/data/2!lines.csv');
if (!csv.ok) throw new Error(`lines.csv: HTTP ${csv.status}`);
const [head, ...lineRows] = (await csv.text()).split(/\r?\n/).map((row) => row.split(','));
const brand = new Map(
  lineRows.map((row) => [row[0], row[head.indexOf('line_symbol1_color')] || row[head.indexOf('line_color_c')]]),
);
/** 太深或太淺的識別色往中間調，淺色、深色底圖上才都看得到。 */
function lineColor(line) {
  if (COLORS[line]) return COLORS[line];
  const hex = brand.get(line);
  if (!/^#[0-9a-f]{6}$/i.test(hex ?? '') || /^#(0{6}|f{6})$/i.test(hex)) return '#8a8f98';
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = () => rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
  while (light() < 80) rgb = rgb.map((v) => v + (255 - v) * 0.1);
  while (light() > 205) rgb = rgb.map((v) => v * 0.95);
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

mkdirSync(cache, { recursive: true });
const { tiles } = await (await fetch('https://tiles.openfreemap.org/planet')).json();
const skipped = [];

const stations = new Map();
const byLine = new Map();
for (const [id, name, , group, members] of rows) {
  const at = points[id] && [points[id][1], points[id][0]];
  if (!at) continue;
  const key = `${group}:${name}`;
  const station = stations.get(key) ?? { name, at: [], lines: new Set() };
  station.at.push(at);
  stations.set(key, station);
  for (const [, line] of members) {
    station.lines.add(line);
    if (!byLine.has(line)) byLine.set(line, []);
    byLine.get(line).push({ name, at, station });
  }
}
const shown = new Set();

/** 只抓沿線的圖磚；兩站離得遠時多抓幾格，容許路線繞彎。 */
async function loadTracks(edges, z) {
  const jobs = new Map();
  const size = 40075 / 2 ** z * 0.82;
  for (const [a, b] of edges) {
    const km = Math.hypot((a.at[0] - b.at[0]) * 91, (a.at[1] - b.at[1]) * 111);
    const margin = Math.ceil(Math.max(0.4, km * 0.15) / size);
    const steps = Math.ceil(km / size) * 2 + 1;
    for (let i = 0; i <= steps; i += 1) {
      const [lng, lat] = [0, 1].map((k) => a.at[k] + ((b.at[k] - a.at[k]) * i) / steps);
      for (let x = tileX(lng, z) - margin; x <= tileX(lng, z) + margin; x += 1)
        for (let y = tileY(lat, z) - margin; y <= tileY(lat, z) + margin; y += 1) jobs.set(`${x}/${y}`, [x, y]);
    }
  }
  const lats = edges.map(([a]) => a.at[1]);
  const tracks = new Tracks((Math.min(...lats) + Math.max(...lats)) / 2);
  const queue = [...jobs.values()];
  console.log(`z${z} 圖磚 ${queue.length} 張`);
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let job = queue.pop(); job; job = queue.pop()) {
        const layer = new VectorTile(new PbfReader(await loadTile(tiles[0], ...job, z))).layers.transportation;
        for (let i = 0; i < (layer?.length ?? 0); i += 1) {
          const feature = layer.feature(i);
          const { class: cls, subclass, service } = feature.properties;
          if (service || (cls !== 'rail' && cls !== 'transit')) continue;
          const { geometry } = feature.toGeoJSON(...job, z);
          for (const line of geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates)
            tracks.add(line, subclass === 'subway' ? 'subway' : 'other');
        }
      }
    }),
  );
  return tracks;
}

// 跨區的線可能被多次選到，同一路線的同一段軌道只畫一次。
const drawnSegments = new Set();

/** wanted：[路線代碼, 要連的車站][] */
async function draw(wanted, z, tolerance) {
  // 先用整條線排出相鄰站再裁範圍，兩端在範圍內、中間在外面的線才不會被硬接起來
  const plans = wanted.map(([line, stops]) => ({
    line,
    edges: connect(byLine.get(line), LOOPS.has(line)).filter((edge) => edge.every((s) => stops.includes(s))),
  }));
  const tracks = await loadTracks(plans.flatMap((p) => p.edges), z);
  return plans.flatMap(({ line, edges }) => {
    const name = lineNames[line][0];
    const subway = SUBWAY.test(name);
    const parts = [];
    for (const [a, b] of edges) {
      const segment = `${line}:${a.at}:${b.at}`;
      if (drawnSegments.has(segment)) continue;
      // 埼玉高速、北大阪急行等名稱看不出是地鐵，分類找不到時就不分類再找一次
      const track =
        tracks.route(a.at, b.at, subway ? 'subway' : 'other', tolerance) ?? tracks.route(a.at, b.at, null, tolerance);
      if (track) {
        parts.push(track);
        drawnSegments.add(segment);
      } else skipped.push(`${name} ${a.name}–${b.name}`);
      shown.add(a.station).add(b.station);
    }
    if (!parts.length) return [];
    return {
      type: 'Feature',
      properties: { t: 'line', name, color: lineColor(line), subway: subway ? 1 : 0 },
      geometry: { type: 'MultiLineString', coordinates: parts },
    };
  });
}

const features = [];
for (const [region, { boxes, lines = [] }] of Object.entries(REGIONS)) {
  const within = ({ at }) => boxes.some((box) => inside(box, at));
  for (const station of stations.values()) if (station.at.some((at) => within({ at }))) shown.add(station);
  const wanted = [];
  for (const [line, all] of byLine) {
    if (NOT_DRAWN.has(line)) continue;
    const near = all.filter(within);
    const stops = lines.includes(line) || near.length * 2 >= all.length ? all : near;
    if (near.length >= 2 || lines.includes(line)) wanted.push([line, stops]);
  }
  console.log(region, wanted.length, '條');
  wanted.sort((a, b) => UNDER.has(b[0]) - UNDER.has(a[0]));
  features.push(...(await draw(wanted, 14, 9)));
}
const shinkansen = await draw(
  Object.entries(SHINKANSEN).map(([line, box]) => [line, byLine.get(line).filter((s) => !box || inside(box, s.at))]),
  11,
  40,
);
for (const { name, at, lines } of shown) {
  const mean = (i) => +(at.reduce((sum, p) => sum + p[i], 0) / at.length).toFixed(5);
  features.push({
    type: 'Feature',
    properties: { t: 'station', name, lines: [...lines].map((l) => lineNames[l][0]).join('、'), n: lines.size },
    geometry: { type: 'Point', coordinates: [mean(0), mean(1)] },
  });
}

const save = (file, list) =>
  writeFileSync(path.join(root, 'public/shrine-map', file), JSON.stringify({ type: 'FeatureCollection', features: list }));
save('rail.json', features);
save('shinkansen.json', shinkansen);
const count = (t) => features.filter((f) => f.properties.t === t).length;
console.log(
  `${count('line')} 條路線、${count('station')} 個車站、新幹線 ${shinkansen.length} 條；略過 ${skipped.length} 段\n${skipped.join('\n')}`,
);
