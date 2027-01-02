import type * as maplibregl from 'maplibre-gl';
import { gsap } from 'gsap';

const maplibreModuleUrl = '/vendor/maplibre-gl/maplibre-gl.mjs';
const maplibreWorkerUrl = '/vendor/maplibre-gl/maplibre-gl-worker.mjs';

// ── 由 <script id="immersive-map-data"> 傳入的資料型別 ─────
interface GeoPoint {
  lat: number;
  lng: number;
}
interface Stop {
  id: string;
  name: string;
  coords: GeoPoint;
  kind?: string;
}
interface Seg {
  mode: string;
  from: string;
  to: string;
  viaCoords: GeoPoint[];
}
interface DayData {
  day: number;
  title: string;
  stopIds: string[];
  segments: Seg[];
}
interface AnchorData {
  id: string;
  lng: number;
  lat: number;
  zoom: number;
  pitch: number;
  bearing: number;
  pos: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
  tag: string;
  title: string;
  desc: string;
  note: string;
  photo: string;
  photoAlt: string;
  day: string;
  dayIntro: string;
  transportIcon: string;
  transportLabel: string;
  departIcon: string;
  departLabel: string;
  /** 此錨點聚焦的停靠點 id（日概覽錨點沒有）；用於刻度尺與標記高亮。 */
  stopId?: string;
  /** 抵達本站那一段在該日 segments 裡的索引（建置期依時間順序配對）；−1 為無。 */
  arrivalSeg?: string;
}
interface MapData {
  mapDefault: { center: GeoPoint; zoom: number };
  allStops: Stop[];
  days: DayData[];
  anchors: AnchorData[];
}

const STYLE_URL: Record<'dark' | 'light', string> = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  light: 'https://tiles.openfreemap.org/styles/positron',
};
const SRC_ALL = 'immersive-route-all';
const SRC_ACTIVE = 'immersive-route-active';
/** 抵達本站的交通段：貼近單一停靠點時單獨highlight，回答「怎麼到這裡的」。 */
const SRC_ARRIVAL = 'immersive-route-arrival';

function currentTheme(): 'dark' | 'light' {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

// ── 鏡頭移位：主體在畫面上的落點方向（每種 HUD 版面推向文字的對側）──
// MapLibre 的 offset 是「目標點相對畫面中心的像素位移」，正值為右／下。
// 位移量隨視窗尺寸縮放並設上限，窄螢幕（HUD 改為上下堆疊）只保留較小的
// 垂直位移，避免主體被推出畫面。
const OFFSET_DIR: Record<AnchorData['pos'], [number, number]> = {
  'bottom-left': [1, -1],
  'bottom-right': [-1, -1],
  'top-left': [1, 1],
  'top-right': [-1, 1],
};

function cameraOffset(pos: AnchorData['pos'], zoom: number): [number, number] {
  const [dx, dy] = OFFSET_DIR[pos] ?? OFFSET_DIR['bottom-left'];
  const w = window.innerWidth;
  const h = window.innerHeight;
  // 同樣的像素位移，在低 zoom 的廣角鏡頭下換算成的地理距離大得多（總覽鏡頭
  // 一個 180px 位移可達 1.9 個經度），會把整個國家推到畫面邊緣。依 zoom 收斂
  // 位移量，讓廣角總覽維持接近置中，貼近單站時才用足位移。
  const damp = Math.min(1, Math.max(0.35, (zoom - 4) / 4));
  if (w <= 640) return [0, dy * Math.min(60, h * 0.07) * damp];
  return [dx * Math.min(180, w * 0.12) * damp, dy * Math.min(90, h * 0.09) * damp];
}

function readVar(name: string, fallback: string): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return resolveColor(raw) || fallback;
}

/**
 * 把 CSS 色彩運算式解析成具體色值。
 *
 * 自訂屬性（--foo）不會被計算成解析後的顏色，getPropertyValue 拿到的是字面值，
 * 例如 `color-mix(in srgb, #e9ebef 32%, transparent)`。maplibre-gl 6 起會拒收
 * 這種值並在樣式驗證時報錯（5 則會吞下去），導致圖層加不進去。
 * 這裡用一個離屏探針讓瀏覽器先算成 rgb()／rgba() 再交給地圖。
 */
function resolveColor(raw: string): string {
  if (!raw) return '';
  const probe = document.createElement('span');
  probe.style.color = raw;
  // 瀏覽器會直接拒絕無效值，此時維持空字串，交由呼叫端用 fallback。
  if (!probe.style.color) return '';
  probe.style.cssText += ';position:absolute;width:0;height:0;visibility:hidden';
  document.documentElement.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  return resolved;
}

function emptyFC(): GeoJSON.FeatureCollection {
  return { type: 'FeatureCollection', features: [] };
}

// ── 工業風載入進度：分階段推進，真正 idle 才視為完成 ──────────
interface LoaderController {
  setStage: (pct: number) => void;
  complete: () => void;
}

function initLoader(reduce: boolean): LoaderController {
  const loaderEl = document.getElementById('immersive-loader');
  const fillEl = document.getElementById('immersive-loader-fill');
  const pctEl = document.getElementById('immersive-loader-pct');
  const mapColEl = document.querySelector<HTMLElement>('.immersive-map-col');

  let current = 0;
  let raf = 0;
  let done = false;

  const render = (target: number): void => {
    current = Math.max(current, Math.min(100, target));
    if (fillEl) fillEl.style.width = `${current}%`;
    if (pctEl) pctEl.textContent = String(Math.round(current));
  };

  const tweenTo = (target: number): void => {
    if (reduce) {
      render(target);
      return;
    }
    cancelAnimationFrame(raf);
    const start = current;
    const startTime = performance.now();
    const duration = 420;
    const step = (now: number): void => {
      const p = Math.min(1, (now - startTime) / duration);
      render(start + (target - start) * p);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  return {
    setStage: tweenTo,
    complete: (): void => {
      if (done) return;
      done = true;
      tweenTo(100);
      window.setTimeout(
        () => {
          loaderEl?.classList.add('is-done');
          mapColEl?.classList.add('is-revealed');
        },
        reduce ? 0 : 340
      );
    },
  };
}

// ── 介面字串 ──────────────────────────────────────────────
// 由伺服器端依語系寫進 <main> 的 data 屬性，腳本本身不綁任何語系；
// 預設值為英文，讓屬性缺漏時仍有可讀的輸出。
const S = {
  focusOn: 'Enter focus mode',
  focusOff: 'Exit focus mode',
  focusOnStatus: 'Focus mode on',
  focusOffStatus: 'Focus mode off',
  share: 'Copy link to this scene',
  shareOk: 'Scene link copied',
  shareFail: 'Copy failed — please copy the URL manually',
  resumeDone: 'Returned to your last scene',
  restartDone: 'Started from the overview',
  routeArrive: 'Arrival leg',
  routeDepart: 'Next leg',
  passExtra: 'Not covered',
  listSep: ', ',
};

function loadStrings(): void {
  const d = (document.getElementById('main-content') as HTMLElement | null)?.dataset;
  if (!d) return;
  S.focusOn = d.imFocusOn || S.focusOn;
  S.focusOff = d.imFocusOff || S.focusOff;
  S.focusOnStatus = d.imFocusOnStatus || S.focusOnStatus;
  S.focusOffStatus = d.imFocusOffStatus || S.focusOffStatus;
  S.share = d.imShare || S.share;
  S.shareOk = d.imShareOk || S.shareOk;
  S.shareFail = d.imShareFail || S.shareFail;
  S.resumeDone = d.imResumeDone || S.resumeDone;
  S.restartDone = d.imRestartDone || S.restartDone;
  S.routeArrive = d.imRouteArrive || S.routeArrive;
  S.routeDepart = d.imRouteDepart || S.routeDepart;
  S.passExtra = d.imPassExtra || S.passExtra;
  S.listSep = d.imListSep || S.listSep;
}

// ── 詳細行程資料：逐日內容預設收合 ────────────────────────
// 內容仍在 HTML 裡（可被搜尋引擎索引、find-in-page 亦能展開），
// 只是不再一次攤開七天的長度。
function initDayFolds(): void {
  const btn = document.getElementById('immersive-days-toggle') as HTMLButtonElement | null;
  const folds = Array.from(document.querySelectorAll<HTMLDetailsElement>('.trip-day-fold'));
  if (!btn || folds.length === 0) return;

  const sync = (): void => {
    const allOpen = folds.every((f) => f.open);
    btn.dataset.state = allOpen ? 'expanded' : 'collapsed';
    btn.textContent = (allOpen ? btn.dataset.collapse : btn.dataset.expand) || '';
  };

  btn.addEventListener('click', () => {
    const expand = btn.dataset.state !== 'expanded';
    folds.forEach((f) => {
      f.open = expand;
    });
    sync();
  });
  folds.forEach((f) => f.addEventListener('toggle', sync));
  sync();
}

export function initTripReportImmersiveClient(): void {
  const dataEl = document.getElementById('immersive-map-data');
  const mapEl = document.getElementById('immersive-map');
  loadStrings();
  initDayFolds();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loader = initLoader(reduce);
  if (!dataEl || !mapEl) {
    loader.complete();
    return;
  }

  let data: MapData;
  try {
    data = JSON.parse(dataEl.textContent || '{}') as MapData;
  } catch {
    loader.complete();
    return;
  }
  if (!data.days || !data.allStops || !data.anchors) {
    loader.complete();
    return;
  }

  animateCounters(reduce);
  // 保底：若地圖引擎遲遲連 style 都無法就緒（如整段網路離線），
  // 最多等 4 秒強制進場，避免載入畫面卡死擋住整篇報告書；
  // 正常情況下 map 的 load 事件會提早觸發，不會等到這裡。
  window.setTimeout(() => loader.complete(), 4000);
  void loadAndInitMap(data, mapEl, reduce, loader);
}

async function loadAndInitMap(data: MapData, mapEl: HTMLElement, reduce: boolean, loader: LoaderController): Promise<void> {
  loader.setStage(15);
  // maplibre-gl 6 起改為具名匯出，沒有 default export。
  const [maplibregl] = await Promise.all([
    import(/* @vite-ignore */ maplibreModuleUrl) as Promise<typeof import('maplibre-gl')>,
    import('maplibre-gl/dist/maplibre-gl.css'),
  ]);
  maplibregl.setWorkerUrl(maplibreWorkerUrl);
  loader.setStage(45);

  const stopById = new Map<string, Stop>(data.allStops.map((s) => [s.id, s]));
  const dayByNum = new Map<number, DayData>(data.days.map((d) => [d.day, d]));

  const segCoords = (seg: Seg): number[][] | null => {
    const from = stopById.get(seg.from);
    const to = stopById.get(seg.to);
    if (!from || !to) return null;
    const pts: number[][] = [[from.coords.lng, from.coords.lat]];
    for (const v of seg.viaCoords ?? []) pts.push([v.lng, v.lat]);
    pts.push([to.coords.lng, to.coords.lat]);
    return pts;
  };

  const toFeatures = (segs: Seg[]): GeoJSON.FeatureCollection => {
    const features: GeoJSON.Feature[] = [];
    for (const seg of segs) {
      const coords = segCoords(seg);
      if (!coords) continue;
      features.push({
        type: 'Feature',
        properties: { night: seg.mode === 'night-train' },
        geometry: { type: 'LineString', coordinates: coords },
      });
    }
    return { type: 'FeatureCollection', features };
  };

  const allFeatures = toFeatures(data.days.flatMap((d) => d.segments));

  let theme = currentTheme();
  const map = new maplibregl.Map({
    container: mapEl,
    style: STYLE_URL[theme],
    center: [data.mapDefault.center.lng, data.mapDefault.center.lat],
    zoom: data.mapDefault.zoom,
    pitch: 0,
    bearing: 0,
    attributionControl: false,
    // 此地圖完全由捲動驅動鏡頭，不開放手動拖曳／滾輪縮放，
    // 否則滾動頁面時會被地圖攔截滾輪事件，跳出「⌘/Ctrl+滾輪」提示。
    interactive: false,
  });
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

  const noteEl = document.querySelector<HTMLElement>('.immersive-scroll-hint');
  map.on('error', () => {
    // tile 載入失敗（本沙箱 proxy 擋 tiles.openfreemap.org，正式環境正常）
    // 不應中斷 HUD 文字／鏡頭邏輯，僅靜默略過視覺回饋。
    void noteEl;
  });

  // ── 常駐標記（沿用 trip-report.css 的 .trip-marker 樣式）───
  const markerByStop = new Map<string, HTMLElement>();
  for (const stop of data.allStops) {
    const el = document.createElement('div');
    const marker = document.createElement('div');
    marker.className = 'trip-marker';
    const dot = document.createElement('div');
    dot.className = 'trip-marker__dot';
    const label = document.createElement('div');
    label.className = 'trip-marker__label';
    label.textContent = stop.name;
    marker.append(dot, label);
    el.appendChild(marker);
    markerByStop.set(stop.id, marker);
    new maplibregl.Marker({ element: el, anchor: 'left' }).setLngLat([stop.coords.lng, stop.coords.lat]).addTo(map);
  }

  const addLayers = (): void => {
    if (map.getSource(SRC_ALL)) return;
    const muted = readVar('--trip-route-muted', 'rgba(150,150,150,0.35)');
    const accent = readVar('--accent', '#e2b565');

    map.addSource(SRC_ALL, { type: 'geojson', data: allFeatures });
    map.addSource(SRC_ACTIVE, { type: 'geojson', data: emptyFC() });
    map.addSource(SRC_ARRIVAL, { type: 'geojson', data: emptyFC() });

    map.addLayer({
      id: `${SRC_ALL}-solid`,
      type: 'line',
      source: SRC_ALL,
      filter: ['!=', ['get', 'night'], true],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': muted, 'line-width': 2, 'line-opacity': 0.55 },
    });
    map.addLayer({
      id: `${SRC_ALL}-night`,
      type: 'line',
      source: SRC_ALL,
      filter: ['==', ['get', 'night'], true],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': muted, 'line-width': 2, 'line-opacity': 0.5, 'line-dasharray': [1.5, 1.5] },
    });
    map.addLayer({
      id: `${SRC_ACTIVE}-solid`,
      type: 'line',
      source: SRC_ACTIVE,
      filter: ['!=', ['get', 'night'], true],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': accent, 'line-width': 4, 'line-opacity': 0.95 },
    });
    map.addLayer({
      id: `${SRC_ACTIVE}-night`,
      type: 'line',
      source: SRC_ACTIVE,
      filter: ['==', ['get', 'night'], true],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': accent, 'line-width': 4, 'line-opacity': 0.9, 'line-dasharray': [1.5, 1.2] },
    });

    // 抵達路徑：柔和的光暈底 + 上層實線，讓「怎麼到這裡的」在貼近單站的
    // 鏡頭下也清楚可辨，同時與整日路線（SRC_ACTIVE）的視覺層級區隔。
    map.addLayer({
      id: `${SRC_ARRIVAL}-glow`,
      type: 'line',
      source: SRC_ARRIVAL,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': accent, 'line-width': 11, 'line-opacity': 0.16, 'line-blur': 5 },
    });
    map.addLayer({
      id: `${SRC_ARRIVAL}-line`,
      type: 'line',
      source: SRC_ARRIVAL,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': accent, 'line-width': 3.2, 'line-opacity': 0.95 },
    });
  };
  map.on('load', () => {
    addLayers();
    loader.setStage(90);
    // 用 load（樣式與圖層就緒）而非 idle（等所有圖磚請求全部落地）
    // 當完成訊號：圖磚仍會在畫面上漸進載入，屬正常網頁地圖體驗，
    // 不需要讓使用者對著讀取畫面多等圖磚全部到齊。
    loader.complete();
  });
  let activeDay: number | null = null;
  let activeShowRoute = false;
  const paintActiveRoute = (segs: Seg[]): void => {
    const src = map.getSource(SRC_ACTIVE) as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData(toFeatures(segs));
  };

  // ── 抵達路徑：畫出「抵達目前這一站」的交通段 ──────────────────
  // 用建置期算好的索引（data-arrival-seg）直接取段，不以 seg.to === stopId
  // 反查：同一天可能造訪同一站兩次（Day 1 橫濱站、Day 5 岡山／丸龜／琴平），
  // 反查會取到第一次那段，甚至同時highlight兩條路徑。索引為 −1 或找不到當日
  // 資料時清空，不留上一站的殘影。
  let activeArrival: { day: number; segIdx: number } | null = null;
  const arrivalSegsFor = (arrival: { day: number; segIdx: number } | null): Seg[] => {
    if (!arrival || arrival.segIdx < 0) return [];
    const seg = dayByNum.get(arrival.day)?.segments[arrival.segIdx];
    return seg ? [seg] : [];
  };
  const paintArrival = (arrival: { day: number; segIdx: number } | null): void => {
    activeArrival = arrival;
    const src = map.getSource(SRC_ARRIVAL) as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData(toFeatures(arrivalSegsFor(arrival)));
  };
  const markDay = (dayIds: Set<string>): void => {
    for (const [id, m] of markerByStop) m.classList.toggle('is-day', dayIds.has(id));
  };
  // 粗金色路線只在「當日概覽」鏡頭（低傾角、可看到整段路線）畫出；
  // 貼近單一停靠點時（高 zoom、低傾角仍會朝地平線拉伸）改為隱藏，
  // 避免長距離路段在透視下被拉成貫穿畫面的尖刺。
  const activateDay = (dayNum: number | null, showRoute: boolean): void => {
    activeShowRoute = showRoute;
    if (activeDay === dayNum) {
      paintActiveRoute(showRoute ? (dayByNum.get(dayNum ?? -1)?.segments ?? []) : []);
      return;
    }
    activeDay = dayNum;
    if (dayNum == null) {
      paintActiveRoute([]);
      markDay(new Set());
      return;
    }
    const d = dayByNum.get(dayNum);
    if (!d) return;
    paintActiveRoute(showRoute ? d.segments : []);
    markDay(new Set(d.stopIds));
  };

  // style.load 於初次載入與每次 setStyle（主題切換）後皆會觸發：重新加回被清空的
  // sources/layers，並依當前作用中的日期重畫路線／當日標記（marker 為 DOM，
  // 其 class 於 setStyle 後仍保留，但路線 source 會被清空需重畫）。
  map.on('style.load', () => {
    addLayers();
    const d = activeDay != null ? dayByNum.get(activeDay) : undefined;
    paintActiveRoute(activeShowRoute && d ? d.segments : []);
    paintArrival(activeArrival);
    if (d) markDay(new Set(d.stopIds));
  });

  // ── HUD DOM ──────────────────────────────────────────
  const hudEl = document.getElementById('immersive-hud');
  const titleClusterEl = document.getElementById('immersive-hud-title-cluster');
  const tagEl = document.getElementById('immersive-hud-tag');
  const titleEl = document.getElementById('immersive-hud-title');
  const transportEl = document.getElementById('immersive-hud-transport');
  const transportArriveRowEl = document.getElementById('immersive-hud-transport-arrive');
  const transportIconEl = document.getElementById('immersive-hud-transport-icon');
  const transportLabelEl = document.getElementById('immersive-hud-transport-label');
  const transportDepartRowEl = document.getElementById('immersive-hud-transport-depart');
  const transportDepartIconEl = document.getElementById('immersive-hud-transport-depart-icon');
  const transportDepartLabelEl = document.getElementById('immersive-hud-transport-depart-label');
  const transportDurEl = document.getElementById('immersive-hud-transport-dur');
  const transportPassEl = document.getElementById('immersive-hud-transport-pass');
  const departDurEl = document.getElementById('immersive-hud-depart-dur');
  const departPassEl = document.getElementById('immersive-hud-depart-pass');
  const metaEl = document.getElementById('immersive-hud-meta');
  const kindEl = document.getElementById('immersive-hud-kind');
  const nextEl = document.getElementById('immersive-hud-next');
  const nextTitleEl = document.getElementById('immersive-hud-next-title');
  const routeBoxEl = document.getElementById('immersive-hud-route');
  const routeDirEl = document.getElementById('immersive-hud-route-dir');
  const routeNameEl = document.getElementById('immersive-hud-route-name');
  const routeViaRowEl = document.getElementById('immersive-hud-route-via-row');
  const routeViaEl = document.getElementById('immersive-hud-route-via');
  const routeSeatRowEl = document.getElementById('immersive-hud-route-seat-row');
  const routeSeatEl = document.getElementById('immersive-hud-route-seat');
  const routeNoteRowEl = document.getElementById('immersive-hud-route-note-row');
  const routeNoteEl = document.getElementById('immersive-hud-route-note');
  const dayboardEl = document.getElementById('immersive-hud-dayboard');
  const dayStopsEl = document.getElementById('immersive-hud-day-stops');
  const dayMoveRowEl = document.getElementById('immersive-hud-day-move-row');
  const dayMoveEl = document.getElementById('immersive-hud-day-move');
  const dayWindowRowEl = document.getElementById('immersive-hud-day-window-row');
  const dayWindowEl = document.getElementById('immersive-hud-day-window');
  const dayCostRowEl = document.getElementById('immersive-hud-day-cost-row');
  const dayCostEl = document.getElementById('immersive-hud-day-cost');
  const descEl = document.getElementById('immersive-hud-desc');
  const noteBoxEl = document.getElementById('immersive-hud-note');
  const linksBoxEl = document.getElementById('immersive-hud-links');
  const linksListEl = document.getElementById('immersive-hud-links-list');
  const liveEl = document.getElementById('immersive-live');
  const mobileRouteIndexEl = document.getElementById('immersive-route-index');
  const mobileRouteTitleEl = document.getElementById('immersive-route-title');
  const mobileRoutePrevEl = document.getElementById('immersive-route-prev') as HTMLButtonElement | null;
  const mobileRouteNextEl = document.getElementById('immersive-route-next') as HTMLButtonElement | null;
  const mapColEl = document.querySelector<HTMLElement>('.immersive-map-col');
  const focusToggleEl = document.getElementById('immersive-focus-toggle') as HTMLButtonElement | null;
  const shareSceneEl = document.getElementById('immersive-share-scene') as HTMLButtonElement | null;
  const actionStatusEl = document.getElementById('immersive-action-status');
  const resumeEl = document.getElementById('immersive-resume');
  const resumeSceneEl = document.getElementById('immersive-resume-scene');
  const resumeContinueEl = document.getElementById('immersive-resume-continue');
  const resumeDismissEl = document.getElementById('immersive-resume-dismiss');
  const photoBoxEl = document.getElementById('immersive-hud-photo');
  const photoImgEl = document.getElementById('immersive-hud-img') as HTMLImageElement | null;
  const photoPlaceholderEl = document.getElementById('immersive-hud-placeholder');

  // ── 懸浮視差（分層）：HUD 文字（前景）位移最大，中層裝飾（刻度／準星／
  // 座標讀數）次之，深層裝飾（外框／四角括號）幾乎不動，疊出真正的縱深。
  // 都疊加在各自既有的定位方式之上（transform 供視差獨用；.immersive-ticks
  // 原本用 transform:translateX(-50%) 置中，改由 gsap xPercent:-50 設定，
  // 與 quickTo 的 x 位移在同一條 transform 上組合，不會互相覆寫）。
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    const midEls = Array.from(document.querySelectorAll<HTMLElement>('.immersive-parallax-mid'));
    const deepEls = Array.from(document.querySelectorAll<HTMLElement>('.immersive-parallax-deep'));
    const ticksEl = document.querySelector<HTMLElement>('.immersive-ticks');
    if (ticksEl) gsap.set(ticksEl, { xPercent: -50 });
    if (deepEls.length > 0) gsap.set(deepEls, { transformPerspective: 1400, transformOrigin: 'center' });

    const layers: Array<{ els: HTMLElement[]; x: number; y: number }> = [
      { els: hudEl ? [hudEl] : [], x: 34, y: 22 },
      { els: midEls, x: 20, y: 13 },
      { els: deepEls, x: 8, y: 5 },
    ];
    const movers = layers
      .filter((l) => l.els.length > 0)
      .map((l) => ({
        x: gsap.quickTo(l.els, 'x', { duration: 0.9, ease: 'power3.out' }),
        y: gsap.quickTo(l.els, 'y', { duration: 0.9, ease: 'power3.out' }),
        magX: l.x,
        magY: l.y,
      }));
    // 深層裝飾（外框／四角括號）額外疊加輕微 3D 傾斜（非單純位移），
    // 讓整個場景隨游標像被「往裡看」一樣轉動，比純平移更有立體縱深感。
    const tilt =
      deepEls.length > 0
        ? {
            rx: gsap.quickTo(deepEls, 'rotationX', { duration: 0.9, ease: 'power3.out' }),
            ry: gsap.quickTo(deepEls, 'rotationY', { duration: 0.9, ease: 'power3.out' }),
          }
        : null;

    const resetParallax = (): void => {
      for (const m of movers) {
        m.x(0);
        m.y(0);
      }
      tilt?.ry(0);
      tilt?.rx(0);
    };

    window.addEventListener('mousemove', (e) => {
      if (window.innerWidth <= 640) {
        resetParallax();
        return;
      }
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      for (const m of movers) {
        m.x(nx * m.magX * 2);
        m.y(ny * m.magY * 2);
      }
      tilt?.ry(nx * 10);
      tilt?.rx(ny * -10);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth <= 640) resetParallax();
    });
  }

  // ── 座標／相機讀數：隨鏡頭飛行的目的地即時更新（經緯度 + 縮放／方位／傾角）──
  const coordsEl = document.getElementById('immersive-coords');
  const camEl = document.getElementById('immersive-cam');
  const progressFillEl = document.getElementById('immersive-progress-fill');
  const progressCountEl = document.getElementById('immersive-progress-count');
  const progressDayEl = document.getElementById('immersive-progress-day');
  const progressStatusEl = document.getElementById('immersive-progress-status');
  const compassNeedleEl = document.getElementById('immersive-compass-needle');
  const compassBearingEl = document.getElementById('immersive-compass-bearing');
  const fmtCoord = (lat: number, lng: number): string =>
    `${Math.abs(lat).toFixed(4)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lng).toFixed(4)}°${lng >= 0 ? 'E' : 'W'}`;
  const fmtCam = (zoom: number, bearing: number, pitch: number): string =>
    `ZOOM ${zoom.toFixed(1)} · BRG ${bearing >= 0 ? '+' : ''}${bearing.toFixed(0)}° · PITCH ${pitch.toFixed(0)}°`;

  // ── 座標／相機／羅盤讀數：隨地圖鏡頭「即時」同步 ────────────────
  // 監聽 MapLibre 的 move 事件，於 flyTo 飛行的每一格畫面讀當下實際的
  // center／zoom／bearing／pitch，讀數本身就是鏡頭正在移動的即時回饋，
  // 而非只在 activate() 當下寫一次目的地座標。羅盤指針保留 CSS 過渡，
  // 逐格更新時會平順追隨鏡頭旋轉。
  const syncTelemetry = (): void => {
    const c = map.getCenter();
    const bearing = map.getBearing();
    if (coordsEl) coordsEl.textContent = fmtCoord(c.lat, c.lng);
    if (camEl) camEl.textContent = fmtCam(map.getZoom(), bearing, map.getPitch());
    const normalizedBearing = ((bearing % 360) + 360) % 360;
    if (compassBearingEl) compassBearingEl.textContent = `${String(Math.round(normalizedBearing)).padStart(3, '0')}°`;
    // 地圖向右旋轉時，北向指針反向旋轉，維持真實方位關係。
    if (compassNeedleEl) compassNeedleEl.style.transform = `rotate(${-bearing}deg)`;
  };
  map.on('move', syncTelemetry);
  syncTelemetry();

  const applyPos = (pos: AnchorData['pos']): void => {
    if (!hudEl) return;
    // 內容採固定的四區分散佈局，pos 只保留作為細微動態／除錯語意；
    // 不再把整組文字搬到同一角落，避免重新形成文字牆。
    hudEl.dataset.layout = pos;
  };

  const hudVector = (pos: AnchorData['pos']): { x: number; y: number } => ({
    'bottom-left': { x: -12, y: 9 },
    'bottom-right': { x: 12, y: 9 },
    'top-left': { x: -12, y: -9 },
    'top-right': { x: 12, y: -9 },
  })[pos];

  // ── HUD 內容切換動畫（GSAP）──────────────────────────────
  // 立即把新內容寫進 DOM（避免捲動快速切換時殘留舊資料），再由 GSAP
  // 時間軸播放「退場（舊內容淡出下沉）→ 寫入 → 進場（新內容錯落淡入）」。
  // 每次切換都先 kill 前一條時間軸；因寫入永遠用當下最新的錨點資料，
  // 即使中途被打斷也只會略過中間畫格、直接呈現最新內容，不會停在舊資料。
  /** 有值就填入並顯示該列，沒值就整列隱藏——避免留下標籤卻沒有內容的空行。 */
  const setRow = (rowEl: HTMLElement | null, valueEl: HTMLElement | null, value?: string): void => {
    if (!rowEl || !valueEl) return;
    if (value) {
      valueEl.textContent = value;
      rowEl.hidden = false;
    } else {
      rowEl.hidden = true;
    }
  };

  /** data-* 的 JSON 欄位：空字串或解析失敗都視為「沒有這塊內容」。 */
  const parseJson = <T,>(raw?: string): T | null => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  };

  /** 交通排的預估時間與 Pass 標記。pass 為 '' 代表未查證，不顯示任何標記。 */
  const setDurAndPass = (
    durEl: HTMLElement | null,
    passEl: HTMLElement | null,
    dur?: string,
    pass?: string
  ): void => {
    if (durEl) {
      durEl.textContent = dur || '';
      durEl.hidden = !dur;
    }
    if (passEl) {
      const covered = pass === '1';
      const known = pass === '1' || pass === '0';
      passEl.textContent = covered ? 'PASS' : S.passExtra;
      passEl.dataset.covered = covered ? '1' : '0';
      passEl.hidden = !known;
    }
  };

  const writeHudContent = (d: DOMStringMap): void => {
    if (tagEl) tagEl.textContent = d.tag || '';
    if (titleEl) titleEl.textContent = d.title || '';
    if (transportEl && transportArriveRowEl && transportIconEl && transportLabelEl && transportDepartRowEl && transportDepartIconEl && transportDepartLabelEl) {
      if (d.transportLabel) {
        transportIconEl.textContent = d.transportIcon || '';
        transportLabelEl.textContent = d.transportLabel;
        transportArriveRowEl.hidden = false;
      } else {
        transportArriveRowEl.hidden = true;
      }
      if (d.departLabel) {
        transportDepartIconEl.textContent = d.departIcon || '';
        transportDepartLabelEl.textContent = d.departLabel;
        transportDepartRowEl.hidden = false;
      } else {
        transportDepartRowEl.hidden = true;
      }
      transportEl.hidden = !d.transportLabel && !d.departLabel;
    }
    // 預估時間與 Pass 涵蓋狀態併進 ARR／DEP 兩排。data-*-pass 為 '' 代表尚未查證，
    // 此時完全不顯示標記，不把未知寫成「已涵蓋」。
    setDurAndPass(transportDurEl, transportPassEl, d.transportDur, d.transportPass);
    setDurAndPass(departDurEl, departPassEl, d.departDur, d.departPass);

    // 停靠點類型與下一站預告
    if (metaEl && kindEl && nextEl && nextTitleEl) {
      if (d.kind) {
        kindEl.textContent = d.kind;
        kindEl.hidden = false;
      } else {
        kindEl.hidden = true;
      }
      if (d.next) {
        nextTitleEl.textContent = d.next;
        nextEl.hidden = false;
      } else {
        nextEl.hidden = true;
      }
      metaEl.hidden = !d.kind && !d.next;
    }

    // 交通路徑明細（經由／座席／注意）
    if (routeBoxEl && routeDirEl && routeNameEl) {
      const route = parseJson<{
        icon?: string;
        label?: string;
        direction?: string;
        via?: string[];
        seat?: string;
        note?: string;
      }>(d.route);
      if (route) {
        routeDirEl.textContent = route.direction === 'depart' ? S.routeDepart : S.routeArrive;
        routeNameEl.textContent = `${route.icon ?? ''} ${route.label ?? ''}`.trim();
        setRow(routeViaRowEl, routeViaEl, route.via?.length ? route.via.join(' › ') : '');
        setRow(routeSeatRowEl, routeSeatEl, route.seat);
        setRow(routeNoteRowEl, routeNoteEl, route.note);
        routeBoxEl.hidden = false;
      } else {
        routeBoxEl.hidden = true;
      }
    }

    // 當日概況（僅日概覽錨點帶 data-dayboard）
    if (dayboardEl && dayStopsEl) {
      const board = parseJson<{ stops?: number; move?: string; window?: string; costJpy?: number }>(d.dayboard);
      if (board) {
        dayStopsEl.textContent = String(board.stops ?? 0);
        setRow(dayMoveRowEl, dayMoveEl, board.move);
        setRow(dayWindowRowEl, dayWindowEl, board.window);
        setRow(
          dayCostRowEl,
          dayCostEl,
          typeof board.costJpy === 'number' ? `¥${board.costJpy.toLocaleString('en-US')}` : ''
        );
        dayboardEl.hidden = false;
      } else {
        dayboardEl.hidden = true;
      }
    }
    if (descEl) descEl.textContent = d.desc || '';
    if (noteBoxEl) {
      if (d.note) {
        noteBoxEl.textContent = '▸ ' + d.note;
        noteBoxEl.hidden = false;
      } else {
        noteBoxEl.hidden = true;
      }
    }
    if (linksBoxEl && linksListEl) {
      // data-links 為 JSON 陣列（label + 選填 url）。沒有 url 的項目沿用詳細
      // 行程資料的做法渲染成純文字，不做成假連結。
      const parsedLinks = parseJson<Array<{ label?: string; url?: string }>>(d.links);
      const links = Array.isArray(parsedLinks) ? parsedLinks : [];
      linksListEl.replaceChildren();
      for (const link of links) {
        if (!link?.label) continue;
        const li = document.createElement('li');
        if (link.url) {
          const a = document.createElement('a');
          a.href = link.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = link.label;
          const ext = document.createElement('span');
          ext.setAttribute('aria-hidden', 'true');
          ext.textContent = '↗';
          a.appendChild(ext);
          li.appendChild(a);
        } else {
          const span = document.createElement('span');
          span.textContent = link.label;
          li.appendChild(span);
        }
        linksListEl.appendChild(li);
      }
      linksBoxEl.hidden = linksListEl.childElementCount === 0;
    }
    if (photoBoxEl && photoImgEl && photoPlaceholderEl) {
      if (d.photo) {
        photoImgEl.src = d.photo;
        photoImgEl.alt = d.photoAlt || d.title || '';
        photoImgEl.hidden = false;
        photoPlaceholderEl.hidden = true;
        photoBoxEl.hidden = false;
      } else {
        // 沒有實際圖片時不顯示「空白照片卡」；裝飾不能冒充內容。
        photoImgEl.hidden = true;
        photoPlaceholderEl.hidden = false;
        photoBoxEl.hidden = true;
      }
    }
  };

  // 座標／相機讀數（telemetryEl）不列入淡出淡入清單：它由 syncTelemetry 隨鏡頭
  // 即時更新文字，若跟著內容切換一起淡出再淡入，捲動時座標會閃爍消失又出現。
  const hudAnimTargets = [
    photoBoxEl,
    titleClusterEl,
    transportEl,
    routeBoxEl,
    dayboardEl,
    descEl,
    noteBoxEl,
    linksBoxEl,
  ].filter((el): el is HTMLElement => el != null);
  let hudTl: gsap.core.Timeline | null = null;
  let hudFirst = true;
  let currentHudLayout: AnchorData['pos'] = 'bottom-left';
  const swapHud = (d: DOMStringMap, nextLayout: AnchorData['pos']): void => {
    if (hudFirst || reduce) {
      // 首次（尚在讀取遮罩下，隨場景一起淡入）或減少動態：直接寫入定位
      applyPos(nextLayout);
      writeHudContent(d);
      gsap.set(hudAnimTargets, { clearProps: 'opacity,transform' });
      currentHudLayout = nextLayout;
      hudFirst = false;
      return;
    }
    hudTl?.kill();
    const exitVector = hudVector(currentHudLayout);
    const entryVector = hudVector(nextLayout);
    hudTl = gsap.timeline();
    // 退場與進場都沿著該構圖的來源方向；中途再次捲動時，GSAP 直接從
    // 當下畫面值接手，因此不必等待舊動畫結束，也不會跳回預設位置。
    hudTl.to(hudAnimTargets, {
      opacity: 0,
      x: exitVector.x,
      y: exitVector.y,
      duration: 0.16,
      ease: 'power2.in',
      overwrite: 'auto',
    });
    hudTl.add(() => {
      applyPos(nextLayout);
      writeHudContent(d);
      currentHudLayout = nextLayout;
    });
    hudTl.fromTo(
      hudAnimTargets,
      { opacity: 0, x: entryVector.x, y: entryVector.y },
      {
        opacity: 1,
        x: 0,
        y: 0,
        duration: 0.4,
        stagger: 0.04,
        ease: 'power3.out',
        onComplete: () => {
          gsap.set(hudAnimTargets, { clearProps: 'opacity,transform' });
        },
      }
    );
  };

  const dayNavDots = Array.from(document.querySelectorAll<HTMLElement>('.immersive-daynav__dot'));
  const anchorEls = Array.from(document.querySelectorAll<HTMLElement>('.immersive-anchor'));
  const anchorTotal = anchorEls.length;
  const progressStorageKey = `milifix:immersive-progress:${location.pathname}`;
  const focusStorageKey = `milifix:immersive-focus:${location.pathname}`;
  const hadExplicitAnchor = location.hash.length > 1;
  const readStorage = (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const writeStorage = (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // 隱私模式或停用儲存時仍保留完整閱讀功能。
    }
  };
  const removeStorage = (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch {
      // 同上，儲存功能失效不應阻擋導覽。
    }
  };
  const storedAnchorId = readStorage(progressStorageKey);

  let statusTimer = 0;
  const showActionStatus = (message: string): void => {
    if (!actionStatusEl) return;
    window.clearTimeout(statusTimer);
    actionStatusEl.textContent = message;
    actionStatusEl.classList.add('is-visible');
    statusTimer = window.setTimeout(() => actionStatusEl.classList.remove('is-visible'), 1800);
  };

  const setFocusMode = (enabled: boolean, announce = false): void => {
    mapColEl?.classList.toggle('is-focus-mode', enabled);
    focusToggleEl?.setAttribute('aria-pressed', String(enabled));
    const label = enabled ? S.focusOff : S.focusOn;
    focusToggleEl?.setAttribute('aria-label', label);
    focusToggleEl?.setAttribute('title', label);
    writeStorage(focusStorageKey, enabled ? '1' : '0');
    if (announce) {
      const message = enabled ? S.focusOnStatus : S.focusOffStatus;
      showActionStatus(message);
      if (liveEl) liveEl.textContent = message;
    }
  };
  setFocusMode(readStorage(focusStorageKey) === '1');
  focusToggleEl?.addEventListener('click', () => {
    setFocusMode(!mapColEl?.classList.contains('is-focus-mode'), true);
  });

  shareSceneEl?.addEventListener('click', async () => {
    const url = location.href;
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      const field = document.createElement('textarea');
      field.value = url;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      copied = document.execCommand('copy');
      field.remove();
    }
    const message = copied ? S.shareOk : S.shareFail;
    showActionStatus(message);
    if (liveEl) liveEl.textContent = message;
    if (copied) {
      shareSceneEl.dataset.state = 'copied';
      shareSceneEl.setAttribute('aria-label', message);
      window.setTimeout(() => {
        delete shareSceneEl.dataset.state;
        shareSceneEl.setAttribute('aria-label', S.share);
      }, 1800);
    }
  });

  const scrollToAnchorAt = (index: number): void => {
    const target = anchorEls[Math.max(0, Math.min(anchorTotal - 1, index))];
    target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  };

  const jumpToStopId = (stopId: string): void => {
    const target = anchorEls.find((a) => {
      if (a.dataset.dayIntro === '1') return false;
      const s = stopById.get(stopId);
      if (!s) return false;
      return (
        Math.abs(Number(a.dataset.lng) - s.coords.lng) < 1e-4 && Math.abs(Number(a.dataset.lat) - s.coords.lat) < 1e-4
      );
    });
    target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  };

  const ruler = initDayRuler(dayByNum, stopById, jumpToStopId);

  let activeStopId: string | null = null;
  let activeAnchorEl: HTMLElement | null = null;
  const activate = (el: HTMLElement): void => {
    // 「與視窗中心最近」的判定每個 scroll rAF 都會重算一次，同一個錨點
    // 停留在中心附近時每次都會拿到同一個 el；沒有這道防呆的話，flyTo／
    // HUD 進退場動畫就會在使用者停止捲動後仍每一幀重播，造成閃爍與
    // 不必要的地圖鏡頭重置。
    if (el === activeAnchorEl) return;
    activeAnchorEl = el;
    const d = el.dataset;
    const camera = {
      center: [Number(d.lng), Number(d.lat)] as [number, number],
      zoom: Number(d.zoom),
      pitch: Number(d.pitch || 0),
      bearing: Number(d.bearing || 0),
    };
    // 鏡頭移位：主體不再固定釘在畫面正中央，而是依該錨點的 HUD 版面推向
    // 對側，留出文字所在的一側；四種版面給出四個方向，連續飛行時鏡頭的
    // 落點也跟著換邊，配合逐站錯開的傾角／方位形成運鏡感。
    const offset = cameraOffset((d.pos as AnchorData['pos']) || 'bottom-left', camera.zoom);
    // jumpTo 的型別不含 offset（僅動畫類鏡頭方法支援），減少動態時改用
    // duration 0 的 easeTo，等同瞬移但同樣吃 offset。
    if (reduce) map.easeTo({ ...camera, offset, duration: 0 });
    else map.flyTo({ ...camera, offset, duration: 1700, curve: 1.4, essential: true });
    // 保底立即同步一次；後續 move 事件會在整段飛行過程持續更新讀數。
    syncTelemetry();

    const anchorIndex = Math.max(1, Number(d.index || '1'));
    const progress = anchorTotal > 1 ? ((anchorIndex - 1) / (anchorTotal - 1)) * 100 : 100;
    if (progressFillEl) progressFillEl.style.transform = `scaleX(${progress / 100})`;
    if (progressCountEl) {
      progressCountEl.textContent = `${String(anchorIndex).padStart(2, '0')} / ${String(anchorTotal).padStart(2, '0')}`;
    }
    if (mobileRouteIndexEl) {
      mobileRouteIndexEl.textContent = `${String(anchorIndex).padStart(2, '0')} / ${String(anchorTotal).padStart(2, '0')}`;
    }
    if (mobileRouteTitleEl) mobileRouteTitleEl.textContent = d.title || '';
    if (mobileRoutePrevEl) mobileRoutePrevEl.disabled = anchorIndex <= 1;
    if (mobileRouteNextEl) mobileRouteNextEl.disabled = anchorIndex >= anchorTotal;
    if (progressDayEl) {
      progressDayEl.textContent = d.day ? `DAY ${String(d.day).padStart(2, '0')}` : d.tag || 'OVERVIEW';
    }
    if (progressStatusEl) {
      progressStatusEl.textContent = d.dayIntro === '1' ? 'DAY ROUTE ACQUIRED' : d.transportLabel || d.departLabel || 'MAP SYNCHRONIZED';
    }

    swapHud(d, (d.pos as AnchorData['pos']) || 'bottom-left');

    const dayNum = d.day ? Number(d.day) : null;
    const isDayIntro = d.dayIntro === '1';
    activateDay(Number.isFinite(dayNum) ? dayNum : null, isDayIntro);
    ruler.rebuild(Number.isFinite(dayNum) ? dayNum : null);

    for (const m of markerByStop.values()) m.classList.remove('is-active');
    if (!isDayIntro) {
      // 優先用錨點自帶的 stopId（精確），僅在缺漏時退回座標比對。
      const matchedStop =
        (d.stopId ? stopById.get(d.stopId) : undefined) ??
        data.allStops.find(
          (s) => Math.abs(s.coords.lng - camera.center[0]) < 1e-4 && Math.abs(s.coords.lat - camera.center[1]) < 1e-4
        );
      // 比對不到就歸零，避免沿用上一站的 id（刻度尺高亮與抵達路徑都依賴它）。
      activeStopId = matchedStop?.id ?? null;
      if (matchedStop) markerByStop.get(matchedStop.id)?.classList.add('is-active');
    } else {
      activeStopId = null;
    }
    ruler.markActive(activeStopId);
    // 抵達路徑只在貼近單一停靠點時畫；日概覽鏡頭已有整日路線，不重複疊加。
    // 用錨點自帶的段索引（建置期依時間順序配對好），避免同一站造訪兩次時取錯段。
    const segIdx = Number(d.arrivalSeg ?? -1);
    paintArrival(isDayIntro || dayNum == null || !Number.isFinite(segIdx) ? null : { day: dayNum, segIdx });

    for (const dot of dayNavDots) {
      const active = Number(dot.dataset.day) === dayNum;
      dot.classList.toggle('is-active', active);
      if (active) dot.setAttribute('aria-current', 'step');
      else dot.removeAttribute('aria-current');
    }

    if (liveEl) {
      liveEl.textContent = [d.tag, d.title, d.transportLabel, d.departLabel].filter(Boolean).join(S.listSep);
    }
    if (d.anchorId) writeStorage(progressStorageKey, d.anchorId);
    if (d.anchorId && location.hash !== `#${encodeURIComponent(d.anchorId)}`) {
      history.replaceState(null, '', `${location.pathname}${location.search}#${encodeURIComponent(d.anchorId)}`);
    }
  };

  let initialAnchor = anchorEls[0];
  try {
    const requestedAnchorId = decodeURIComponent(location.hash.slice(1));
    initialAnchor = anchorEls.find((a) => a.dataset.anchorId === requestedAnchorId) ?? initialAnchor;
  } catch {
    // 無效 percent-encoding 不應阻擋報告載入，回到總覽即可。
  }
  if (initialAnchor) {
    activate(initialAnchor);
    if (initialAnchor !== anchorEls[0]) {
      requestAnimationFrame(() => initialAnchor.scrollIntoView({ behavior: 'auto', block: 'center' }));
    }
  }

  const storedAnchor = storedAnchorId
    ? anchorEls.find((anchor) => anchor.dataset.anchorId === storedAnchorId && anchor !== anchorEls[0])
    : undefined;
  if (!hadExplicitAnchor && storedAnchor && resumeEl) {
    if (resumeSceneEl) resumeSceneEl.textContent = storedAnchor.dataset.title || storedAnchor.dataset.tag || '';
    resumeEl.hidden = false;
    requestAnimationFrame(() => resumeEl.classList.add('is-visible'));
    resumeContinueEl?.addEventListener('click', () => {
      storedAnchor.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      resumeEl.classList.remove('is-visible');
      window.setTimeout(() => (resumeEl.hidden = true), reduce ? 0 : 260);
      showActionStatus(S.resumeDone);
    });
    resumeDismissEl?.addEventListener('click', () => {
      removeStorage(progressStorageKey);
      resumeEl.classList.remove('is-visible');
      window.setTimeout(() => (resumeEl.hidden = true), reduce ? 0 : 260);
      showActionStatus(S.restartDone);
    });
  }

  // ── 捲動 → 啟用錨點：改用「與視窗中心最近」精準判定 ──────────
  // 原本用 IntersectionObserver 搭配一條縮出來的中央帶（rootMargin），
  // entries.find 只取批次中「第一個」符合的 entry；快速捲動時同一批
  // 可能有多個 entry 同時觸發，取到的未必是真正離畫面中心最近、使用者
  // 視覺焦點所在的那個，且窄帶本身在極快速捲動（如觸控板慣性滑動）下
  // 可能整段被跳過，導致 HUD 卡在舊資料不更新。改為在每個 rAF 節流的
  // scroll 事件中，直接算出全部錨點裡「中點離視窗中心最近」的那一個
  // 再啟用，精準且不會有帶寬漏判的問題；錨點數量（數十個）逐一讀取
  // getBoundingClientRect 的成本可忽略。
  let scrollTicking = false;
  let lastWidth = window.innerWidth;
  let viewingRoute = true;
  const pickClosestAnchor = (): void => {
    const centerY = window.innerHeight / 2;
    let best: HTMLElement | null = null;
    let bestDist = Infinity;
    for (const a of anchorEls) {
      const rect = a.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      const dist = Math.abs(mid - centerY);
      if (dist < bestDist) {
        bestDist = dist;
        best = a;
      }
    }
    viewingRoute = bestDist <= centerY;
    if (best) activate(best);
  };
  const onScrollOrResize = (): void => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      // 橫直切換會改變整條軌道的高度。保留目前這站，讀到下方行程時則不拉回地圖。
      if (lastWidth !== window.innerWidth && viewingRoute) {
        activeAnchorEl?.scrollIntoView({ behavior: 'instant', block: 'center' });
      }
      lastWidth = window.innerWidth;
      pickClosestAnchor();
      scrollTicking = false;
    });
  };
  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });

  mobileRoutePrevEl?.addEventListener('click', () => {
    const index = activeAnchorEl ? anchorEls.indexOf(activeAnchorEl) : 0;
    scrollToAnchorAt(index - 1);
  });
  mobileRouteNextEl?.addEventListener('click', () => {
    const index = activeAnchorEl ? anchorEls.indexOf(activeAnchorEl) : 0;
    scrollToAnchorAt(index + 1);
  });

  // 桌面用左右方向鍵前後切換場景；不攔截輸入欄位，也不改寫熟悉的上下捲動。
  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, button, a, [contenteditable="true"]')) return;
    const stageRect = document.querySelector<HTMLElement>('.immersive-stage')?.getBoundingClientRect();
    if (!stageRect || stageRect.bottom <= 0 || stageRect.top >= window.innerHeight) return;
    event.preventDefault();
    const index = activeAnchorEl ? anchorEls.indexOf(activeAnchorEl) : 0;
    scrollToAnchorAt(index + (event.key === 'ArrowRight' ? 1 : -1));
  });

  // ── Day 導覽：跳到該日的日概覽錨點 ─────────────────────
  for (const dot of dayNavDots) {
    dot.addEventListener('click', () => {
      const dayNum = dot.dataset.day;
      const target = anchorEls.find((a) => a.dataset.day === dayNum && a.dataset.dayIntro === '1');
      target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    });
  }

  for (const [id, marker] of markerByStop) {
    marker.addEventListener('click', () => jumpToStopId(id));
  }

  // ── 主題切換：監聽 html data-theme，切換深色／positron 淺色地圖底圖 ──
  // setStyle 會清空 sources/layers，於上方 style.load 事件重新加回並重畫當前路線。
  const themeObserver = new MutationObserver(() => {
    const next = currentTheme();
    if (next === theme) return;
    theme = next;
    map.setStyle(STYLE_URL[theme]);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

// ── 左側當日行程刻度尺：僅列出目前所在日的停靠點；hover 時浮動
//    標籤隨游標 Y 位置移動，點擊任一刻度／軌道即跳到最近的停靠點。
interface DayRulerController {
  rebuild: (dayNum: number | null) => void;
  markActive: (stopId: string | null) => void;
}

function initDayRuler(
  dayByNum: Map<number, DayData>,
  stopById: Map<string, Stop>,
  jumpToStopId: (stopId: string) => void
): DayRulerController {
  const rulerEl = document.getElementById('immersive-day-ruler');
  const trackEl = document.getElementById('immersive-day-ruler-track');
  const dayLabelEl = document.getElementById('immersive-day-ruler-daylabel');
  const cursorEl = document.getElementById('immersive-day-ruler-cursor');
  const cursorNameEl = document.getElementById('immersive-day-ruler-cursor-name');
  if (!rulerEl || !trackEl || !dayLabelEl || !cursorEl || !cursorNameEl) {
    return { rebuild: () => {}, markActive: () => {} };
  }

  let ticks: Array<{ el: HTMLButtonElement; stopId: string; pct: number }> = [];
  let currentDay: number | null = null;

  const nearestTick = (relYPct: number) => {
    let best = ticks[0];
    let bestDist = Infinity;
    for (const t of ticks) {
      const dist = Math.abs(t.pct - relYPct);
      if (dist < bestDist) {
        bestDist = dist;
        best = t;
      }
    }
    return best;
  };

  const rebuild = (dayNum: number | null): void => {
    if (dayNum === currentDay) return;
    currentDay = dayNum;
    trackEl.innerHTML = '';
    ticks = [];
    const d = dayNum != null ? dayByNum.get(dayNum) : undefined;
    if (!d || d.stopIds.length === 0) {
      rulerEl.classList.remove('is-visible');
      return;
    }
    rulerEl.classList.add('is-visible');
    dayLabelEl.textContent = `DAY ${String(dayNum).padStart(2, '0')}`;
    const n = d.stopIds.length;
    d.stopIds.forEach((stopId, i) => {
      const pct = n === 1 ? 50 : (i / (n - 1)) * 100;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'immersive-day-ruler__tick';
      btn.style.top = `${pct}%`;
      btn.setAttribute('aria-label', stopById.get(stopId)?.name || '');
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        jumpToStopId(stopId);
      });
      trackEl.appendChild(btn);
      ticks.push({ el: btn, stopId, pct });
    });
  };

  trackEl.addEventListener('mousemove', (e) => {
    if (ticks.length === 0) return;
    const rect = trackEl.getBoundingClientRect();
    const relY = rect.height > 0 ? ((e.clientY - rect.top) / rect.height) * 100 : 0;
    const nearest = nearestTick(relY);
    for (const t of ticks) t.el.classList.toggle('is-near', t === nearest);
    cursorNameEl.textContent = stopById.get(nearest.stopId)?.name || '';
    cursorEl.style.top = `${Math.max(0, Math.min(rect.height, e.clientY - rect.top))}px`;
    cursorEl.hidden = false;
  });
  trackEl.addEventListener('mouseleave', () => {
    cursorEl.hidden = true;
    for (const t of ticks) t.el.classList.remove('is-near');
  });
  trackEl.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('.immersive-day-ruler__tick')) return;
    if (ticks.length === 0) return;
    const rect = trackEl.getBoundingClientRect();
    const relY = rect.height > 0 ? ((e.clientY - rect.top) / rect.height) * 100 : 0;
    jumpToStopId(nearestTick(relY).stopId);
  });

  return {
    rebuild,
    markActive: (stopId: string | null): void => {
      for (const t of ticks) {
        const active = t.stopId === stopId;
        t.el.classList.toggle('is-active', active);
        if (active) t.el.setAttribute('aria-current', 'step');
        else t.el.removeAttribute('aria-current');
      }
    },
  };
}

function animateCounters(reduce: boolean): void {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-count-to]'));
  for (const el of els) {
    const target = Number(el.dataset.countTo || '0');
    if (!Number.isFinite(target)) continue;
    if (reduce) {
      el.textContent = formatCount(target);
      continue;
    }
    const duration = 1400;
    const start = performance.now();
    const step = (now: number): void => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatCount(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = formatCount(target);
    };
    requestAnimationFrame(step);
  }
}

function formatCount(n: number): string {
  return n.toLocaleString('en-US');
}
