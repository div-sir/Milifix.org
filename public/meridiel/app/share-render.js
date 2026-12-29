/* ============================================================
   MERIDIEL — Share card renderer (canvas 2D, no DOM, no React)
   One draw function produces the still image (progress = 1) and
   every frame of the animated video (progress 0 → 1), so the PNG
   and the video always match. Geometry helpers are exported for
   unit tests.
   ============================================================ */

import { wordmark } from "./pixel-type.js";

// Layouts are authored on a 1080-px-wide grid and scaled to the canvas.
export const FORMATS = {
  story: { width: 1080, height: 1920 },
  post: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
};

export const THEMES = {
  meridiel: {
    bg: "#fbfaf7", panel: "#1d4a5c", land: "#a2e1d7", landEdge: "#568e89",
    ink: "#16181d", soft: "#383e48", route: "#a93a24", dot: "#fbfaf7",
    lines: ["#f0b24a", "#c64a31", "#1f4d3d", "#e8793a"], glow: "#fbfaf788",
  },
  paper: { bg: "#F3EAD6", panel: "#EADCBF", land: "#D8C59E", landEdge: "#C4AE82", ink: "#16181D", soft: "#5A5348", route: "#B04A30", dot: "#16181D", glow: "rgba(176,74,48,0.25)" },
  night: { bg: "#0E1820", panel: "#132530", land: "#22404F", landEdge: "#2E5263", ink: "#F3EAD6", soft: "#A9B7BE", route: "#E8A33D", dot: "#F3EAD6", glow: "rgba(232,163,61,0.35)" },
  minimal: { bg: "#FFFFFF", panel: "#F4F4F2", land: "#E3E3DF", landEdge: "#D2D2CC", ink: "#111111", soft: "#6B6B6B", route: "#111111", dot: "#111111", glow: "rgba(17,17,17,0.12)" },
};

const SERIF = "'DM Serif Display', Georgia, 'Noto Serif TC', 'Songti TC', 'Hiragino Mincho ProN', serif";
const MONO = "'Space Mono', 'SFMono-Regular', Menlo, 'PingFang TC', 'Hiragino Sans', 'Noto Sans TC', monospace";
export const FONT_FAMILIES = ["DM Serif Display", "Space Mono", "Space Grotesk"];

/* ---------- geometry ---------- */
const RAD = Math.PI / 180;

export function wrapLng(lng) {
  let x = ((lng + 180) % 360 + 360) % 360 - 180;
  if (x === -180 && lng > 0) x = 180;
  return x;
}

export function circularMeanLng(lngs) {
  if (!lngs.length) return 0;
  let sx = 0, sy = 0;
  lngs.forEach((l) => { sx += Math.cos(l * RAD); sy += Math.sin(l * RAD); });
  if (Math.abs(sx) < 1e-9 && Math.abs(sy) < 1e-9) return 0;
  return Math.atan2(sy, sx) / RAD;
}

// Great-circle points from a to b ({lat, lng}); longitudes are unwrapped
// (continuous, may leave [-180, 180]) so a route never jumps across the map.
export function greatCircle(a, b, segments) {
  const n = segments || 48;
  const toVec = (p) => [Math.cos(p.lat * RAD) * Math.cos(p.lng * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lng * RAD), Math.sin(p.lat * RAD)];
  const va = toVec(a), vb = toVec(b);
  const dot = Math.min(1, Math.max(-1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]));
  const omega = Math.acos(dot);
  const points = [];
  let prevLng = a.lng;
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    let v;
    if (omega < 1e-6) v = va;
    else {
      const s1 = Math.sin((1 - f) * omega) / Math.sin(omega);
      const s2 = Math.sin(f * omega) / Math.sin(omega);
      v = [s1 * va[0] + s2 * vb[0], s1 * va[1] + s2 * vb[1], s1 * va[2] + s2 * vb[2]];
    }
    const lat = Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD;
    let lng = Math.atan2(v[1], v[0]) / RAD;
    while (lng - prevLng > 180) lng -= 360;
    while (lng - prevLng < -180) lng += 360;
    prevLng = lng;
    points.push({ lat, lng });
  }
  return points;
}

/**
 * Fit an equirectangular view around the given points, centred on their
 * circular-mean longitude, padded, and stretched to the box aspect ratio.
 * Returns { center, minX, maxX, minY, maxY } in (relative lng, lat) degrees.
 */
export function fitView(points, aspect) {
  if (!points.length) return { center: 0, minX: -180, maxX: 180, minY: -60, maxY: 80, k: Math.cos(10 * RAD) };
  const center = circularMeanLng(points.map((p) => p.lng));
  const xs = points.map((p) => wrapLng(p.lng - center));
  const ys = points.map((p) => p.lat);
  let minX = Math.min(...xs), maxX = Math.max(...xs);
  let minY = Math.min(...ys), maxY = Math.max(...ys);
  const padX = Math.max((maxX - minX) * 0.18, 12);
  const padY = Math.max((maxY - minY) * 0.22, 8);
  minX -= padX; maxX += padX; minY -= padY; maxY += padY;
  const midY = (minY + maxY) / 2;
  const k = Math.max(Math.cos(midY * RAD), 0.35); // shrink x like the real map
  const w = (maxX - minX) * k, h = maxY - minY;
  if (w / h < aspect) {
    const grow = (aspect * h / k - (maxX - minX)) / 2;
    minX -= grow; maxX += grow;
  } else {
    const grow = ((maxX - minX) * k / aspect - h) / 2;
    minY -= grow; maxY += grow;
  }
  // Never zoom out past the whole world, nor past where land ends.
  if (maxX - minX > 360) { const c = (minX + maxX) / 2; minX = c - 180; maxX = c + 180; }
  if (minY < -62) { maxY = Math.min(84, maxY + (-62 - minY)); minY = -62; }
  if (maxY > 84) { minY = Math.max(-62, minY - (maxY - 84)); maxY = 84; }
  return { center, minX, maxX, minY, maxY, k };
}

// The view's own width/height ratio once clamped to the world.
export function viewAspect(view) {
  return ((view.maxX - view.minX) * (view.k || 1)) / (view.maxY - view.minY);
}

// Shrink the map box to the view's shape (a whole-world view is wider than
// a story's map slot) and centre it in the slot, instead of filling it
// with empty ocean.
export function fitRect(slot, view) {
  const aspect = viewAspect(view);
  if (aspect <= slot.w / slot.h + 1e-6) return slot;
  const h = Math.max(slot.w / aspect, slot.h * 0.45);
  return { x: slot.x, y: slot.y + (slot.h - h) / 2, w: slot.w, h };
}

export function project(view, lng, lat, rect) {
  const x = rect.x + ((lng - view.center) - view.minX) / (view.maxX - view.minX) * rect.w;
  const y = rect.y + (view.maxY - lat) / (view.maxY - view.minY) * rect.h;
  return [x, y];
}

/* ---------- animation timeline ---------- */
export const TIMELINE = { routesStart: 0.08, routesEnd: 0.72, countEnd: 0.8 };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);

// How much of route i (of n) is drawn at progress p.
export function routeProgress(i, n, p) {
  if (n <= 0) return 1;
  const { routesStart, routesEnd } = TIMELINE;
  const span = (routesEnd - routesStart) / n;
  const start = routesStart + i * span * 0.85;
  return clamp01((p - start) / (span * 1.6));
}

/* ---------- drawing ---------- */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitText(ctx, text, font, size, maxWidth) {
  let s = size;
  ctx.font = font.replace("{s}", s);
  while (s > 18 && ctx.measureText(text).width > maxWidth) {
    s -= 2;
    ctx.font = font.replace("{s}", s);
  }
  return s;
}

export function drawLand(ctx, land, view, rect, theme) {
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 28);
  ctx.clip();
  ctx.fillStyle = theme.panel;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = theme.land;
  ctx.strokeStyle = theme.landEdge;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = "round";
  const ring = (coords) => {
    let prev = null;
    coords.forEach(([lng, lat], i) => {
      let rel = wrapLng(lng - view.center);
      if (prev != null && Math.abs(rel - prev) > 180) rel += rel > prev ? -360 : 360;
      prev = rel;
      const [x, y] = project(view, rel + view.center, lat, rect);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
  };
  (land || []).forEach((feature) => {
    const g = feature && feature.geometry;
    if (!g) return;
    const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    polys.forEach((poly) => {
      ctx.beginPath();
      poly.forEach(ring);
      ctx.fill("evenodd");
      ctx.stroke();
    });
  });
  ctx.restore();
}

export function drawRoutes(ctx, routes, view, rect, theme, p, u) {
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 28);
  ctx.clip();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const n = routes.length;
  const dots = new Map();
  // On a whole-world view a route that leaves one edge re-enters at the
  // other, so draw each route (and its airports) once per world copy.
  const offsets = view.maxX - view.minX >= 300 ? [-360, 0, 360] : [0];
  routes.forEach((route, i) => {
    const f = routeProgress(i, n, p);
    if (f <= 0) return;
    const stroke = theme.lines ? theme.lines[i % theme.lines.length] : theme.route;
    const pts = route.points;
    const upto = Math.max(1, Math.round(f * (pts.length - 1)));
    offsets.forEach((off) => {
      const xy = pts.slice(0, upto + 1).map((q) => project(view, q.lng + off, q.lat, rect));
      // soft glow, then the line itself
      [[theme.glow, 10 * u], [stroke, (theme.lines ? 5 : 3.6) * u]].forEach(([color, width]) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        xy.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      });
      dots.set(route.fromKey + off, project(view, route.from.lng + off, route.from.lat, rect));
      if (f >= 1) dots.set(route.toKey + off, project(view, route.to.lng + off, route.to.lat, rect));
      else {
        // the plane: a bright point at the head of the line
        const [hx, hy] = xy[xy.length - 1];
        ctx.fillStyle = stroke;
        ctx.beginPath();
        ctx.arc(hx, hy, 7 * u, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  });
  ctx.fillStyle = theme.dot;
  dots.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, (theme.lines ? 7 : 5.5) * u, 0, Math.PI * 2);
    ctx.fill();
    if (theme.lines) {
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 3 * u;
      ctx.stroke();
    }
  });
  ctx.restore();
}

/**
 * Prepare the data a card needs once (routes are relatively costly).
 * flights: hydrated flights ({ from:{lat,lng,code}, to:{…} }).
 */
export function prepareScene(flights, mapAspect) {
  const usable = flights.filter((f) => f && f.from && f.to && isFinite(f.from.lat) && isFinite(f.to.lat) && isFinite(f.from.lng) && isFinite(f.to.lng));
  const sorted = [...usable].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const points = [];
  sorted.forEach((f) => { points.push(f.from, f.to); });
  const view = fitView(points, mapAspect);
  const routes = sorted.map((f) => {
    const start = { lat: f.from.lat, lng: wrapLng(f.from.lng - view.center) + view.center };
    const pts = greatCircle(start, { lat: f.to.lat, lng: f.to.lng }, 48);
    const lastLng = pts[pts.length - 1].lng;
    return {
      points: pts,
      from: start,
      to: { lat: f.to.lat, lng: lastLng },
      fromKey: f.from.code || `${f.from.lat},${f.from.lng}`,
      toKey: f.to.code || `${f.to.lat},${f.to.lng}`,
    };
  });
  return { view, routes };
}

// Layout boxes in 1080-grid units for each format.
export function layoutFor(format) {
  const { width, height } = FORMATS[format] || FORMATS.post;
  const m = 72;
  if (format === "story") {
    return { width, height, header: { x: m, y: 150 }, map: { x: m, y: 470, w: width - 2 * m, h: 760 }, stats: { x: m, y: 1300, w: width - 2 * m, h: 420, cols: 2, rows: 3 }, footer: height - 110 };
  }
  if (format === "square") {
    return { width, height, header: { x: m, y: 96 }, map: { x: m, y: 300, w: width - 2 * m, h: 470 }, stats: { x: m, y: 810, w: width - 2 * m, h: 170, cols: 3, rows: 1 }, footer: height - 52 };
  }
  return { width, height, header: { x: m, y: 110 }, map: { x: m, y: 340, w: width - 2 * m, h: 560 }, stats: { x: m, y: 950, w: width - 2 * m, h: 300, cols: 3, rows: 2 }, footer: height - 60 };
}

/**
 * Draw one frame.
 * card: { format, theme, title, subtitle, brand, footer, stats: [{ value, label, decimals, suffix }], formatNumber }
 * scene: from prepareScene(); land: GeoJSON features (may be empty).
 */
export function drawCard(ctx, card, scene, land, progress) {
  const p = progress == null ? 1 : clamp01(progress);
  const L = layoutFor(card.format);
  const theme = THEMES[card.theme] || THEMES.meridiel;
  const displayFont = theme.lines ? '700 {s}px "Space Grotesk", sans-serif' : `400 {s}px ${SERIF}`;
  const scale = ctx.canvas.width / L.width;
  const u = 1;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.textBaseline = "alphabetic";

  // background
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, L.width, L.height);

  // header fades/slides in over the first moments
  const head = easeOut(p / TIMELINE.routesStart);
  ctx.globalAlpha = head;
  if (theme === THEMES.meridiel) {
    const unit = 5;
    let left = L.header.x;
    for (const { blocks, width } of wordmark) {
      ctx.fillStyle = theme.ink;
      for (const [x, y, w, h] of blocks) {
        ctx.fillRect(left + x * unit, L.header.y + (y - 9) * unit, w * unit, h * unit);
      }
      left += (width + 1) * unit;
    }
  } else {
    ctx.fillStyle = theme.route;
    ctx.font = `700 26px ${MONO}`;
    ctx.fillText(card.brand.toUpperCase(), L.header.x, L.header.y);
  }
  ctx.fillStyle = theme.ink;
  const titleSize = fitText(ctx, card.title, displayFont, card.format === "square" ? 84 : 100, L.width - 2 * L.header.x);
  ctx.fillText(card.title, L.header.x, L.header.y + 24 + titleSize);
  ctx.fillStyle = theme.soft;
  ctx.font = `400 28px ${MONO}`;
  ctx.fillText(card.subtitle, L.header.x, L.header.y + 24 + titleSize + 56);
  ctx.globalAlpha = 1;

  // map
  const mapRect = fitRect(L.map, scene.view);
  drawLand(ctx, land, scene.view, mapRect, theme);
  drawRoutes(ctx, scene.routes, scene.view, mapRect, theme, p, u);
  ctx.strokeStyle = theme.landEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, mapRect.x, mapRect.y, mapRect.w, mapRect.h, 28);
  ctx.stroke();

  // stats count up
  const count = easeOut((p - TIMELINE.routesStart) / (TIMELINE.countEnd - TIMELINE.routesStart));
  const { cols, rows } = L.stats;
  const cellW = L.stats.w / cols, cellH = L.stats.h / rows;
  card.stats.slice(0, cols * rows).forEach((stat, i) => {
    const cx = L.stats.x + (i % cols) * cellW;
    const cy = L.stats.y + Math.floor(i / cols) * cellH;
    ctx.fillStyle = theme.ink;
    const shown = stat.value * count;
    const text = card.formatNumber(stat.decimals ? shown : Math.round(shown), stat.decimals) + (stat.suffix || "");
    const size = fitText(ctx, text, displayFont, rows === 1 ? 76 : 88, cellW - 24);
    ctx.fillText(text, cx, cy + size);
    ctx.fillStyle = theme.soft;
    ctx.font = `400 26px ${MONO}`;
    ctx.fillText(stat.label, cx, cy + size + 44);
  });

  // footer
  ctx.fillStyle = theme.soft;
  ctx.font = `400 24px ${MONO}`;
  ctx.fillText(card.footer, L.header.x, L.footer);
  ctx.restore();
}
