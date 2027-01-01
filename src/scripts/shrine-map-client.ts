// 神社地圖的畫面與互動。狀態只有一份（MapState），網址是它的序列化結果；
// 任何操作都走 update() → render()，清單、面板與地圖不會各說各話。
//
// 清單由 Astro 直接輸出，地圖載入失敗時搜尋、篩選與介紹仍可用。
//
// 與 trip-report 相同作法：maplibre-gl 從 public/vendor 載入（不進 bundle、
// 不吃 performance budget），CSS 動態 import，樣式用 OpenFreeMap（免 key）。
import type { Map as MapLibreMap, MapLayerMouseEvent } from 'maplibre-gl';
import {
  EMPTY_FILTERS,
  placeInfoUrl,
  facetCount,
  formatKm,
  hasFilters,
  instagramEmbedUrl,
  instagramHeight,
  matchedItems,
  matches,
  nearest,
  limitedPhoto,
  etiquetteImage,
  omamoriPhoto,
  parseState,
  serializeState,
  shrineCrest,
  shrinePhoto,
  shrineThumb,
} from '../lib/shrine-map-state';
import { t } from './shrine-i18n';
import { initShrineFeedback } from './shrine-feedback';
import { initShrineSubmission } from './shrine-submission';
import { shrineFestivalsPath, shrinePath } from '../i18n/routes';
import { externalLink, fitCalendarLinks, h, icon, present } from './shrine-dom';
import type { Child } from './shrine-dom';
import type { ShrineIconName } from '../lib/shrine-icons';
import { currentItems, japanToday, periodText, yenText } from '../lib/limited-items';
import type { LimitedType } from '../data/limited-items';
import type { FacetKey, KnownValues, LatLng, MapState, MapViewName, ShrinePhoto, ShrinePoint } from '../lib/shrine-map-state';

// 使用完整網址，避免 Vite 開發模式在 public 模組後加上 ?import。
const maplibreModuleUrl = new URL('/vendor/maplibre-gl/maplibre-gl.mjs', location.origin).href;
const maplibreWorkerUrl = '/vendor/maplibre-gl/maplibre-gl-worker.mjs';

const STYLE_URL: Record<'dark' | 'light', string> = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  light: 'https://tiles.openfreemap.org/styles/positron',
};

/** 低於這個縮放層級，圖釘會疊成一團，改顯示城市徽章。 */
const CITY_BADGE_ZOOM = 8.5;
/** 超過這個距離，「離我最近」對行程沒有意義。 */
const NEARBY_LIMIT_KM = 60;
/** 「附近順遊」只列這個直線距離內的；東北、北海道一區就橫跨兩百公里。 */
const DETOUR_LIMIT_KM = 30;
/** 低於這個層級圖釘縮成小圓點，整座城市才看得出分布。 */
const SMALL_PIN_ZOOM = 11.3;
/** 照片圖釘的半徑（px），與 .shrine-pin.has-photo 的尺寸一致。 */
const PHOTO_RADIUS = 23;
/** 讓 list 依序只留 rows。順序沒變就不動：重新插入會打斷延遲載入的圖片，手機上要捲一下才會出現。 */
const arrange = (list: HTMLElement, rows: HTMLElement[]): void => {
  if (rows.length === list.children.length && rows.every((row, i) => row === list.children[i])) return;
  list.replaceChildren(...rows);
};
/** 各地路線的資料較大，放大到看得見時才載入；新幹線一開始就畫。 */
const RAIL_ZOOM = 8;
const RAIL_LAYERS = ['shrine-shinkansen', 'shrine-shinkansen-name', 'shrine-rail-line', 'shrine-rail-name', 'shrine-station', 'shrine-station-name'];
/** 下方抽屜版面；手機橫放太矮放不下抽屜，改用左側面板。要和 shrine-map.css 的條件一致。 */
const MOBILE_QUERY = '(max-width: 700px) and (min-height: 501px), (max-width: 559px)';
/** 空間小：懸浮窗預設收起，換頁時自動關閉。 */
const COMPACT_QUERY = '(max-width: 900px), (max-height: 500px)';

interface FestivalEntry {
  id: string;
  place: string;
  title: string;
  summary: string;
  end: string;
  when: string;
}

interface LimitedEntry {
  id: string;
  place: string;
  type: LimitedType;
  typeLabel: string;
  title: string;
  summary: string;
  start: string;
  end?: string;
  priceYen?: number;
  sourceUrl: string;
  photo?: ShrinePhoto;
}

interface OmamoriEntry {
  id: string;
  place: string;
  name: string;
  nameJa?: string;
  wish: string;
  priceYen?: number;
  priceFrom?: boolean;
  sourceUrl?: string;
  popular?: boolean;
  photo: ShrinePhoto | null;
}

type PickTab = 'latest' | 'popular' | 'omamori';
/** 「最新限定」最多列幾項，其餘在左側的限定分頁。 */
const LATEST_MAX = 6;
/** 搜尋到御守或限定品時，一張卡片最多列幾項。 */
const HITS_MAX = 3;
/** 螢幕夠寬才預設打開「精選」，否則會擠到地圖。 */
const PICKS_QUERY = '(min-width: 1200px) and (min-height: 501px)';

/** 換深淺色：新畫面從按下的按鈕以圓形展開，中間升起太陽或月亮。不支援或減少動態時直接切換。 */
function switchTheme(from: HTMLElement, next: string, apply: () => void): void {
  const root = document.documentElement;
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply();
    return;
  }
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const orb = document.createElement('div');
  orb.className = `shrine-orb is-${next}`;
  orb.setAttribute('aria-hidden', 'true');
  orb.style.left = `${x}px`;
  orb.style.top = `${y}px`;
  root.classList.add('is-theme-switching');
  const transition = document.startViewTransition(() => {
    // 快速連按時，前一次的還沒清掉；同名元素會讓特效失效
    document.querySelectorAll('.shrine-orb').forEach((el) => el.remove());
    document.body.append(orb);
    apply();
  });
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'both', pseudoElement: '::view-transition-new(root)' },
      );
      root.animate(
        [
          { transform: 'translateY(45%) scale(0.3)', opacity: 0 },
          { transform: 'none', opacity: 1, offset: 0.45 },
          { transform: 'scale(1.5)', opacity: 0 },
        ],
        { duration: 750, easing: 'ease-out', fill: 'both', pseudoElement: '::view-transition-new(shrine-orb)' },
      );
    })
    .catch(() => {});
  void transition.finished.finally(() => {
    orb.remove();
    if (!document.querySelector('.shrine-orb')) root.classList.remove('is-theme-switching');
  });
}

const PRICE_UNKNOWN = t('金額以現場為準');
/** 並列資訊之間的分隔 */
const DOT = t('・');

/** 偏好設定；無痕模式等情況存不了就只在這次有效。 */
const stored = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const store = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 存不了不影響使用
  }
};

let threadsEmbedScript: Promise<void> | null = null;
const loadThreadsEmbedScript = (): Promise<void> => {
  threadsEmbedScript ??= new Promise((resolve) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.threads.com/embed.js';
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });
  return threadsEmbedScript;
};

/** 用 Meta tokenless oEmbed 把貼文直接嵌進介紹；失敗保留連結。 */
const embedThreadsPost = async (url: string, container: HTMLElement): Promise<void> => {
  try {
    const res = await fetch(
      `https://graph.threads.com/v1.0/oembed?url=${encodeURIComponent(url)}&maxwidth=420`,
    );
    if (!res.ok) return;
    const data = (await res.json()) as { html?: string };
    if (!data.html || !container.isConnected) return;
    const doc = new DOMParser().parseFromString(data.html, 'text/html');
    for (const script of doc.querySelectorAll('script')) script.remove();
    container.replaceChildren(...[...doc.body.childNodes].map((n) => document.importNode(n, true)));
    const w = window as unknown as { instgrm?: { Embeds?: { process?: () => void } } };
    // 腳本載入時只處理當下的貼文；之後才插入的（第二篇起）沒有 process 可叫時，重新載入一次
    if (threadsEmbedScript && !w.instgrm?.Embeds?.process) threadsEmbedScript = null;
    await loadThreadsEmbedScript();
    w.instgrm?.Embeds?.process?.();
  } catch {
    // 保留原本的 Threads 連結
  }
};

/**
 * IG 的嵌入頁直接放進 iframe，不載入 IG 的腳本：它和 Threads 的腳本共用
 * window.instgrm，一起載入會互相蓋掉。點貼文本身就會開 IG；網址無法嵌入時保留連結。
 */
const embedInstagramPost = (url: string, container: HTMLElement): void => {
  const src = instagramEmbedUrl(url);
  if (!src) return;
  const frame = h('iframe', { src, title: t('Instagram 貼文'), class: 'shrine-place__ig', allowfullscreen: '' });
  // 嵌入頁載入後會回報自己的高度；沒回報就用 CSS 的預設高度，內容可在框內捲動
  const resize = (event: MessageEvent): void => {
    if (!frame.isConnected) {
      window.removeEventListener('message', resize);
      return;
    }
    if (event.source !== frame.contentWindow) return;
    const height = instagramHeight(event.data);
    if (height) frame.style.height = `${height}px`;
  };
  container.replaceChildren(frame);
  window.addEventListener('message', resize);
};

export function initShrineMapClient(): void {
  const byId = <T extends HTMLElement = HTMLElement>(id: string): T => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`shrine map: missing #${id}`);
    return el as T;
  };

  const { festivals, limited, mainCities, omamori, places, recommended, themeLabels, wishThemes } = JSON.parse(
    byId('shrine-map-data').textContent || '{}',
  ) as {
    festivals: FestivalEntry[];
    limited: LimitedEntry[];
    mainCities: string[];
    omamori: OmamoriEntry[];
    places: ShrinePoint[];
    recommended: string[];
    themeLabels: Record<string, string>;
    wishThemes: string[];
  };
  // 有獨立按鈕的地區＝主要地區
  const bySlug = new Map(places.map((p) => [p.slug, p]));
  const openSubmission = initShrineSubmission(places);
  const panel = byId('shrine-map-panel');
  const searchEl = byId<HTMLInputElement>('shrine-search');
  const chipsEl = byId('shrine-chips');
  const cityChip = byId('shrine-city');
  const cityHint = byId('shrine-city-hint');
  const tabsEl = byId('shrine-tabs');
  const placesEl = byId('shrine-places');
  const limitedEl = byId('shrine-limited');
  const detailEl = byId('shrine-detail');
  const scrollEl = byId('shrine-sheet-scroll');
  const listEl = byId('shrine-list');
  const countEl = byId('shrine-count');
  const clearEl = byId('shrine-clear');
  const nearEl = byId<HTMLButtonElement>('shrine-near');
  const moreEl = byId('shrine-more');
  const messageEl = byId('shrine-message');
  const nearbyEl = byId('shrine-nearby');
  const nearbyList = byId('shrine-nearby-list');
  const nearbyToggle = byId<HTMLButtonElement>('shrine-nearby-toggle');
  const picksEl = byId('shrine-picks');
  const picksList = byId('shrine-picks-list');
  const picksAll = byId('shrine-picks-all');
  const picksFilter = byId('shrine-picks-filter');
  const picksSearch = byId<HTMLInputElement>('shrine-picks-search');
  const picksEmpty = byId('shrine-picks-empty');
  const picksScroll = byId('shrine-picks-scroll');
  const picksToggle = byId<HTMLButtonElement>('shrine-picks-toggle');
  const pickTabs = [...picksEl.querySelectorAll<HTMLButtonElement>('[data-pick]')];
  const railEl = byId<HTMLButtonElement>('shrine-rail');
  const settingsEl = byId<HTMLDialogElement>('shrine-settings');
  const photoToggle = byId<HTMLInputElement>('shrine-photo-toggle');
  const noteEl = byId('shrine-map-note');
  const handleEl = byId('shrine-sheet-handle');
  const sheetEl = handleEl.parentElement as HTMLElement;
  let gliding = false;
  let sheetMove: Animation | null = null;
  const facetButtons = [...chipsEl.querySelectorAll<HTMLButtonElement>('[data-facet]')];
  const itemBySlug = new Map(
    [...listEl.querySelectorAll<HTMLLIElement>('li')].map((li) => [li.dataset.slug ?? '', li]),
  );
  const isMobile = window.matchMedia(MOBILE_QUERY);
  const isCompact = window.matchMedia(COMPACT_QUERY);

  const known: KnownValues = {
    cities: [...new Set(places.map((p) => p.city))],
    kinds: [...new Set(places.map((p) => p.kind))],
    themes: Object.keys(themeLabels),
    levels: [...new Set(places.map((p) => p.level))],
    places: places.map((p) => p.slug),
  };

  let state = parseState(location.search, known);
  let showAll = false;
  let userAt: LatLng | null = null;
  let mapView: MapView | null = null;
  let showRail = stored('shrine-rail') !== 'off';
  let showPhotos = stored('shrine-photos') !== 'off';
  // 手機畫面小，附近順遊預設收起
  let nearbyOpen = !isCompact.matches;

  const widePicks = window.matchMedia(PICKS_QUERY);
  let picksOpen = widePicks.matches && stored('shrine-picks') !== 'off';
  let picksReturn = false;
  let pickOrigin: HTMLElement | null = null;
  let pickTab: PickTab = 'latest';

  // 期限以日本當天計算；頁面久沒重新部署，過期的也會自己消失
  const today = japanToday();
  const current = currentItems(limited, today, t);
  for (const p of places) {
    p.items = [
      ...current
        .filter(({ item }) => item.place === p.slug)
        .map(({ item }) => ({ typeLabel: item.type === 'festival' ? t('限定活動') : t('限定{0}', item.typeLabel), name: item.title, parts: [item.typeLabel, item.summary] })),
      ...omamori
        .filter((o) => o.place === p.slug)
        .map((o) => ({ typeLabel: t('御守'), name: o.name, parts: [o.nameJa ?? '', o.wish] })),
    ].map(({ typeLabel, name, parts }) => ({ typeLabel, name, text: [typeLabel, name, ...parts].join(' ').toLowerCase() }));
  }
  const limitedSlugs = new Set(current.map(({ item }) => item.place));
  const limitedList = byId('shrine-limited-list');
  const limitedRows = new Map(
    [...limitedList.querySelectorAll<HTMLLIElement>('[data-limited]')].map((li) => [li.dataset.limited, li]),
  );
  arrange(
    limitedList,
    current.flatMap(({ item, status }) => {
      const li = limitedRows.get(item.id);
      const slot = li?.querySelector<HTMLElement>('[data-status]');
      if (!li || !slot) return [];
      slot.textContent = status.label;
      li.querySelector('.shrine-goods')?.classList.toggle('is-upcoming', status.state === 'upcoming');
      return [li];
    }),
  );
  fitCalendarLinks(limitedList);
  byId('shrine-limited-count').textContent = current.length ? String(current.length) : '';
  byId('shrine-limited-empty').hidden = current.length > 0;
  const activeCount = current.filter(({ status }) => status.state === 'active').length;
  if (current.length) {
    byId('shrine-limited-title').textContent = [
      activeCount && t('進行中 {0} 項', activeCount),
      current.length > activeCount && t('即將開始 {0} 項', current.length - activeCount),
    ]
      .filter(Boolean)
      .join(t('，'));
  }

  /** 地圖上該出現的地點：限定分頁只看有限定品的，其餘依篩選。 */
  const mapPlaces = (): ShrinePoint[] =>
    state.view === 'limited' ? places.filter((p) => limitedSlugs.has(p.slug)) : visiblePlaces();
  const visiblePlaces = (): ShrinePoint[] => places.filter((p) => matches(p, state));

  const askAfterShare = initShrineFeedback();

  // ── 狀態更新 ────────────────────────────────────────────
  /** push：從清單開啟地點，手機返回鍵要能關掉它。其他改動只更新網址。 */
  const update = (patch: Partial<MapState>, push = false): void => {
    const before = state;
    state = { ...state, ...patch };
    const url = `${location.pathname}${serializeState(state)}`;
    const depth = (history.state as { shrineDepth?: number } | null)?.shrineDepth ?? 0;
    if (push) history.pushState({ shrineDepth: depth + 1 }, '', url);
    else history.replaceState(history.state, '', url);
    render(before);
  };

  const openPlace = (slug: string): void => {
    // 已經開著一間時直接換掉，連看幾間後按一次返回就回到清單
    if (state.place !== slug) update({ place: slug }, state.place === null);
  };
  const goBack = (): void => {
    const depth = (history.state as { shrineDepth?: number } | null)?.shrineDepth ?? 0;
    if (depth > 0) history.back();
    else update({ place: null });
  };

  window.addEventListener('popstate', () => {
    const before = state;
    state = parseState(location.search, known);
    searchEl.value = state.query;
    render(before);
  });

  // ── 面板內容 ────────────────────────────────────────────
  const backButton = (): HTMLButtonElement => {
    const btn = h('button', { type: 'button', class: 'shrine-textbtn shrine-place__back' }, `← ${t('返回')}`);
    btn.addEventListener('click', goBack);
    return btn;
  };

  const shareButton = (title: string): HTMLButtonElement => {
    const btn = h('button', { type: 'button', class: 'shrine-iconbtn', title: t('分享'), 'aria-label': t('分享') }, icon('share'));
    btn.addEventListener('click', async () => {
      const url = location.href;
      try {
        if (isCompact.matches && navigator.share) {
          await navigator.share({ title, url });
          askAfterShare(t('謝謝你分享！順便幫我們評個分吧。'));
          return;
        }
        await navigator.clipboard.writeText(url);
        say(t('已複製連結'));
        askAfterShare(t('連結已複製。順便幫我們評個分吧。'));
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        say(t('無法複製，請用網址列'));
      }
    });
    return btn;
  };

  const thumb = (p: ShrinePoint, cover = false): HTMLElement =>
    h(
      'span',
      { class: 'shrine-thumb', 'aria-hidden': 'true' },
      h('span', { class: `shrine-glyph is-${p.kind}` }),
      p.photo && h('img', { src: cover ? shrinePhoto(p.slug) : shrineThumb(p.slug), alt: '' }),
    );

  const renderNearby = (p: ShrinePoint | null): void => {
    const others = p
      ? nearest(places.filter((o) => o.slug !== p.slug), p)
          .filter(({ km }) => km <= DETOUR_LIMIT_KM)
          .slice(0, 3)
      : [];
    nearbyToggle.hidden = !others.length;
    nearbyEl.hidden = !others.length || !nearbyOpen;
    nearbyToggle.setAttribute('aria-expanded', String(!nearbyEl.hidden));
    nearbyList.replaceChildren(
      ...others.map(({ point, km }) =>
        h(
          'li',
          {},
          h(
            'a',
            { class: 'shrine-item', href: shrinePath(t.lang, point.slug), 'data-place': point.slug },
            thumb(point),
            h(
              'span',
              { class: 'shrine-item__body' },
              h('span', { class: 'shrine-item__name' }, point.nameZh),
              h('span', { class: 'shrine-item__meta' }, t('直線 {0}', formatKm(km, t))),
            ),
          ),
        ),
      ),
    );
  };

  // ── 精選：桌機右欄、手機抽屜共用同一份內容 ───────────
  const pickLink = (place: ShrinePoint, className: string, ...children: Child[]): HTMLElement =>
    h(
      'li',
      {},
      h('a', { class: className, href: shrinePath(t.lang, place.slug), 'data-place': place.slug }, ...children),
    );
  const pickRow = (place: ShrinePoint, image: HTMLElement, name: string, meta: Child, detail: Child, cover: boolean): HTMLElement =>
    pickLink(
      place, cover ? 'shrine-pick is-cover' : 'shrine-pick', image,
      h('span', { class: 'shrine-pick__title' },
        h('span', { class: 'shrine-item__name' }, name),
        h('span', { class: 'shrine-pick__meta' }, meta),
      ),
      detail,
    );
  const pickLocation = (label: string): HTMLElement =>
    h('span', { class: 'shrine-pick__location' }, icon('place'), label);
  /** 有實拍照的優先，兩組內各自把人氣款排在前面。 */
  const byPhotoThenPopularity = (a: OmamoriEntry, b: OmamoriEntry): number =>
    Number(Boolean(b.photo)) - Number(Boolean(a.photo)) || Number(Boolean(b.popular)) - Number(Boolean(a.popular));
  const omamoriPrice = (o: OmamoriEntry): string =>
    o.priceYen ? yenText(o.priceYen, o.priceFrom, t) : PRICE_UNKNOWN;
  const pickPrice = (price: string): HTMLElement =>
    h('span', { class: `shrine-picks__fact${price === PRICE_UNKNOWN ? ' is-unknown' : ''}` }, price);

  // 精選連到寺社介紹，介紹中同一列改列日文名稱。
  const charmRow = (o: OmamoriEntry, place?: ShrinePoint): HTMLElement => {
    const className = o.photo ? 'shrine-pick is-charm has-photo' : 'shrine-pick is-charm';
    const children = [
      place
        ? h('span', { class: 'shrine-pick__location' }, place.cityLabel, DOT, place.nameZh)
        : o.nameJa && o.nameJa !== o.name && h('span', { class: 'shrine-pick__location', lang: 'ja' }, o.nameJa),
      h('strong', { class: 'shrine-item__name' }, o.name,
        !place && o.popular && h('span', { class: 'shrine-omamori__hot' }, t('人氣'))),
      h('span', { class: 'shrine-pick__meta' }, o.wish),
      pickPrice(omamoriPrice(o)),
      o.photo && h('img', { src: omamoriPhoto(o.id), alt: place ? '' : t('{0}的照片', o.name), width: '480', height: '640', loading: 'lazy' }),
    ];
    return place ? pickLink(place, className, ...children) : h('li', { class: className }, ...children);
  };

  // 御守只在第一次打開時建立。篩選只動這份清單，不改地圖的搜尋條件。
  const makeCharmRows = () => [...omamori].sort(byPhotoThenPopularity).flatMap((o) => {
    const place = bySlug.get(o.place);
    if (!place) return [];
    const text = [o.name, o.nameJa, o.wish, place.nameZh, place.nameJa, place.cityLabel, place.area].join(' ').toLowerCase();
    return [{ text, row: charmRow(o, place) }];
  });
  let charmRows: ReturnType<typeof makeCharmRows> | undefined;
  const matchingCharms = (): HTMLElement[] => {
    charmRows ??= makeCharmRows();
    const words = picksSearch.value.toLowerCase().split(/\s+/).filter(Boolean);
    return charmRows.filter(({ text }) => words.every((word) => text.includes(word))).map(({ row }) => row);
  };

  // 剛開始授與的在前，還沒開始的依日期接在後面
  const latest = current
    .filter(({ item }) => item.type !== 'festival' && bySlug.has(item.place))
    .sort((a, b) =>
      a.status.state !== b.status.state
        ? a.status.state === 'active'
          ? -1
          : 1
        : a.status.state === 'active'
          ? b.item.start.localeCompare(a.item.start)
          : a.item.start.localeCompare(b.item.start),
    )
    .slice(0, LATEST_MAX);
  const pickRows: Record<PickTab, () => HTMLElement[]> = {
    latest: () =>
      latest.flatMap(({ item, status }, i) => {
        const place = bySlug.get(item.place);
        if (!place) return [];
        const cover = i === 0 && Boolean(item.photo || place.photo);
        const image = item.photo
          ? h('span', { class: 'shrine-thumb', 'aria-hidden': 'true' }, h('img', { src: limitedPhoto(item.id), alt: '' }))
          : thumb(place, cover);
        const location = `${place.cityLabel}${DOT}${place.nameZh}`;
        const meta = cover
          ? h(
              'span',
              {},
              h('span', { class: `shrine-pick__type is-${item.type}` }, icon(item.type), item.typeLabel),
              pickLocation(location),
            )
          : h(
              'span',
              { class: 'shrine-pick__location', title: item.typeLabel },
              icon(item.type),
              h('span', { class: 'shrine-sr' }, item.typeLabel),
              location,
            );
        const detail = h(
          'span',
          { class: 'shrine-pick__info' },
          h('span', { class: 'shrine-pick__period' }, icon('calendar'), periodText(item, t)),
          h('span', { class: `shrine-pick__status is-${status.state}` }, status.label),
          item.priceYen ? pickPrice(yenText(item.priceYen)) : null,
        );
        return [pickRow(place, image, item.title, meta, detail, cover)];
      }),
    popular: () =>
      recommended.flatMap((slug, i) => {
        const place = bySlug.get(slug);
        if (!place) return [];
        const cover = i === 0 && Boolean(place.photo);
        const area = [place.cityLabel, place.area, cover && place.levelReason].filter(Boolean).join(DOT);
        const detail = cover
          ? h('span', { class: 'shrine-item__why' }, place.whyGo)
          : h('span', { class: 'shrine-pick__location' }, t('{1}，步行 {0} 分鐘', place.walkMinutes, place.walkFrom ?? place.nearestStation));
        return [pickRow(place, thumb(place, cover), place.nameZh, cover ? pickLocation(area) : area, detail, cover)];
      }),
    omamori: matchingCharms,
  };
  const showPickRows = (): void => {
    const rows = pickRows[pickTab]();
    arrange(picksList, rows);
    picksEmpty.hidden = pickTab !== 'omamori' || rows.length > 0;
    picksScroll.scrollTop = 0;
  };
  const setPickTab = (tab: PickTab): void => {
    pickTab = tab;
    for (const btn of pickTabs) btn.setAttribute('aria-pressed', String(btn.dataset.pick === tab));
    picksAll.hidden = tab !== 'latest';
    picksFilter.hidden = tab !== 'omamori';
    picksScroll.classList.toggle('is-charms', tab === 'omamori');
    showPickRows();
  };
  picksSearch.addEventListener('input', showPickRows);
  /** 看地點時右側讓給「附近順遊」，回到清單再出現。 */
  const renderPicks = (): void => {
    picksToggle.hidden = Boolean(state.place);
    picksEl.hidden = !picksOpen || Boolean(state.place);
    picksToggle.setAttribute('aria-expanded', String(!picksEl.hidden));
    if (!picksEl.hidden && !picksList.childElementCount) setPickTab(pickTab);
  };
  if (!latest.length) {
    pickTab = 'popular';
    for (const btn of pickTabs) if (btn.dataset.pick === 'latest') btn.hidden = true;
  }

  const festivalSection = (p: ShrinePoint): Child[] => {
    const items = festivals.filter((f) => f.place === p.slug && f.end >= today);
    if (!items.length) return [];
    return [
      h('h3', { class: 'shrine-place__sub' }, t('每年祭典')),
      h(
        'ul',
        { class: 'shrine-place__festivals' },
        ...items.map((f) =>
          h(
            'li',
            {},
            h('a', { href: `${shrineFestivalsPath(t.lang)}/#${f.id}` }, f.title),
            h('span', { class: 'shrine-item__meta' }, `${f.when}${DOT}${t('往年日期')}`),
            h('span', {}, f.summary),
          ),
        ),
      ),
    ];
  };

  const omamoriSection = (p: ShrinePoint): Child[] => {
    const items = omamori.filter((o) => o.place === p.slug).sort(byPhotoThenPopularity);
    if (!items.length) return [];
    return [
      h('h3', { class: 'shrine-place__sub' }, t('御守')),
      h('ul', { class: 'shrine-omamori shrine-list' }, ...items.map((o) => charmRow(o))),
    ];
  };

  const credit = ({ author, license, licenseUrl, source }: ShrinePhoto, label = t('照片')): (Node | string)[] => [
    t('{0}：', label),
    externalLink(source, '', author),
    DOT,
    licenseUrl ? externalLink(licenseUrl, '', license) : license,
  ];

  const photoFigure = (p: ShrinePoint): HTMLElement | null => {
    if (!p.photo) return null;
    return h(
      'figure',
      { class: 'shrine-photo' },
      h('img', { src: shrinePhoto(p.slug), alt: t('{0}的照片', p.nameZh), width: '800', height: '500' }),
    );
  };

  /** 照片授權（CC 要求標示）與細節說明，收在介紹最下面。 */
  const creditsBlock = (p: ShrinePoint): HTMLElement | null => {
    const goods = omamori.filter((o) => o.place === p.slug);
    const lines = present([
      goods.length > 0 && h('p', {}, t('御守款式與金額可能調整，照片不一定是目前的樣式，請以現場為準。')),
      p.photo && h('p', {}, ...credit(p.photo)),
      ...goods.map((o) => o.photo && h('p', {}, ...credit(o.photo, t('{0}照片', o.name)))),
      ...current.map(({ item }) => item.place === p.slug && item.photo && h('p', {}, ...credit(item.photo, t('{0}照片', item.title)))),
      p.crest && h('p', {}, t(p.kind === 'temple' ? '浮水印：寺紋「{0}」。' : '浮水印：神紋「{0}」。', p.crest.name), ...credit(p.crest, t('圖'))),
    ]);
    return lines.length
      ? h('details', { class: 'shrine-place__credits' }, h('summary', {}, t('圖片來源與說明')), ...lines)
      : null;
  };

  const officialLink = (url: string): HTMLAnchorElement => {
    const link = externalLink(url, 'shrine-iconbtn', '');
    link.title = t('官方網站（開放時間以此為準）');
    link.setAttribute('aria-label', t('官方網站（開放時間以此為準）'));
    link.append(icon('globe'));
    return link;
  };

  const placeInfoLink = (p: ShrinePoint): HTMLAnchorElement => {
    const link = externalLink(placeInfoUrl(p), 'shrine-iconbtn is-primary', '');
    link.title = t('在 Google 地圖看詳細資訊');
    link.setAttribute('aria-label', t('在 Google 地圖看詳細資訊'));
    link.append(icon('place'));
    return link;
  };

  /** 怎麼拜：一步一張圖。寺廟不拍手，也沒有二拜與一拜 */
  const worshipSteps = ({ kind, claps = 2 }: ShrinePoint): HTMLElement => {
    const steps: [image: string, label: string, times?: number][] =
      kind === 'temple'
        ? [
            ['bow', t('山門前鞠躬'), 1],
            ['wash', t('洗手漱口')],
            ['offering', t('投賽錢')],
            ['pray', t('合掌，不拍手')],
          ]
        : [
            ['bow-torii', t('鳥居前鞠躬'), 1],
            ['wash', t('洗手漱口')],
            ['offering', t('投賽錢')],
            ['bow', t('二拜'), 2],
            ['clap', claps === 4 ? t('四拍手') : t('二拍手'), claps],
            ['pray', t('祈願')],
            ['bow', t('一拜'), 1],
          ];
    return h(
      'ol',
      { class: 'shrine-steps is-mini' },
      ...steps.map(([image, label, times]) =>
        h(
          'li',
          {},
          h(
            'span',
            { class: 'shrine-steps__pic' },
            h('img', {
              src: etiquetteImage(image),
              alt: '',
              width: '320',
              height: '240',
              loading: 'lazy',
            }),
            times ? h('b', { 'aria-hidden': 'true' }, `×${times}`) : null,
          ),
          h('span', {}, label),
        ),
      ),
    );
  };

  const renderPlace = (p: ShrinePoint): void => {
    const themeText = (wish: boolean): string =>
      p.themes
        .filter((theme) => wishThemes.includes(theme) === wish)
        .map((theme) => themeLabels[theme])
        .join(t('、'));
    const fact = (name: ShrineIconName, term: string, text: string, ...more: Child[]): Child[] =>
      text ? [h('dt', {}, icon(name), term), h('dd', {}, text, ...more)] : [];
    // 和限定分頁同一張卡片；這裡已經在這個地點，名稱不用再是連結
    const limitedHere = current
      .filter(({ item }) => item.place === p.slug)
      .flatMap(({ item }) => {
        const card = limitedRows.get(item.id)?.querySelector('.shrine-goods')?.cloneNode(true) as HTMLElement | undefined;
        if (!card) return [];
        card.classList.add('shrine-place__limited');
        card.querySelector('.shrine-goods__place')?.remove();
        card.querySelector('img')?.setAttribute('loading', 'eager');
        card.querySelector('.shrine-goods__name')?.replaceWith(h('strong', { class: 'shrine-goods__name' }, item.title));
        return [card];
      });
    const crest = p.crest && h('div', { class: 'shrine-crest', 'aria-hidden': 'true' }, h('span'));
    crest?.style.setProperty('--crest', `url("${shrineCrest(p.slug)}")`);
    detailEl.replaceChildren(
      ...present([
      h('div', { class: 'shrine-place__bar' }, backButton(), placeInfoLink(p), p.officialUrl && officialLink(p.officialUrl), shareButton(p.nameZh)),
      photoFigure(p),
      crest,
      h('p', { class: 'shrine-place__meta' }, [p.cityLabel, p.area, p.kindLabel].join(DOT)),
      h('h2', { class: 'shrine-place__title', tabindex: '-1' }, p.nameZh),
      h('p', { class: 'shrine-place__ja', lang: 'ja' }, `${p.nameJa}（${p.reading}）`),
      h('p', { class: 'shrine-place__why' }, p.whyGo),
      h('button', { type: 'button', class: 'shrine-btn shrine-place__submit', 'aria-haspopup': 'dialog' }, icon('camera'), t('投稿貼文或照片')),
      ...limitedHere,
      h(
        'dl',
        { class: 'shrine-place__facts' },
        ...fact(
          'train',
          t('怎麼去'),
          t('{1}，步行約 {0} 分鐘', p.walkMinutes, p.nearestStation),
          h(
            'span',
            { class: 'shrine-place__level' },
            h('span', { class: 'shrine-level', 'data-level': p.level, 'aria-hidden': 'true' }),
            [p.levelLabel, p.levelReason].filter(Boolean).join(t('，')),
          ),
        ),
        ...fact('clock', t('留多久'), t('{0}–{1} 分鐘', p.stayMinutes[0], p.stayMinutes[1])),
        ...fact('heart', t('求什麼'), themeText(true)),
        ...fact('picks', t('特色'), themeText(false)),
      ),
      h('h3', { class: 'shrine-place__sub' }, t('看什麼')),
      h('ul', { class: 'shrine-place__list' }, ...p.highlights.map((text) => h('li', {}, text))),
      ...festivalSection(p),
      ...omamoriSection(p),
      h(
        'section',
        { class: 'shrine-place__worship' },
        h('h3', { class: 'shrine-place__sub' }, t('怎麼拜')),
        worshipSteps(p),
        h(
          'p',
          { class: 'shrine-place__text' },
          t(p.kind === 'temple' ? '御朱印請先參拜，再到納經所領取。' : '御朱印請先參拜，再到社務所領取。'),
        ),
      ),
      p.note && h('p', { class: 'shrine-place__note' }, p.note),
      p.photoProhibited && h('p', { class: 'shrine-place__note' }, t('官網明示禁止營利攝影與圖片轉用，參拜時請勿作商業拍攝。')),
      ]),
    );
    detailEl.querySelector('.shrine-place__submit')?.addEventListener('click', () => openSubmission(p));

    if (p.contributions?.length) {
      detailEl.append(
        h('h3', { class: 'shrine-place__sub' }, t('旅人投稿')),
        ...p.contributions.map(({ lang, credit, text, photos }) =>
          h('article', { class: 'shrine-contribution' },
            h('strong', {}, credit || t('匿名')),
            text && h('p', { class: 'shrine-place__text', lang }, text),
            ...(photos ?? []).map(({ file, alt }) =>
              h('img', { src: `/shrine-map/contributions/${file}`, alt, lang, loading: 'lazy' }),
            ),
          ),
        ),
      );
    }

    const posts = [
      ...p.threadsUrls.map((url) => ({ url, site: 'Threads', embed: embedThreadsPost })),
      ...p.instagramUrls.map((url) => ({ url, site: 'Instagram', embed: embedInstagramPost })),
    ];
    if (posts.length) {
      const slots = posts.map(({ url, site }, i) =>
        h(
          'div',
          { class: 'shrine-place__embed' },
          externalLink(url, 'shrine-place__official', `${t('在 {0} 開啟貼文', site)}${posts.length > 1 ? ` ${i + 1}` : ''}`),
        ),
      );
      detailEl.append(
        h('h3', { class: 'shrine-place__sub' }, posts.length > 1 ? t('相關貼文（{0} 篇）', posts.length) : t('相關貼文')),
        ...slots,
      );
      // 捲到附近才向 Threads／Instagram 要內容，只看介紹的人不必等第三方；每篇各自載入
      const observer = new IntersectionObserver(
        (entries) => {
          for (const { isIntersecting, target } of entries) {
            const index = slots.indexOf(target as HTMLDivElement);
            if (!isIntersecting || index < 0) continue;
            observer.unobserve(target);
            void posts[index].embed(posts[index].url, slots[index]);
          }
        },
        { root: scrollEl, rootMargin: '200px 0px' },
      );
      for (const slot of slots) observer.observe(slot);
    }
    const credits = creditsBlock(p);
    if (credits) detailEl.append(credits);
  };

  let listKey = '';
  const renderList = (): void => {
    // 開關介紹、切分頁時條件沒變，清單就不必重算
    const key = JSON.stringify([state.city, state.kind, state.theme, state.level, state.query, state.view, showAll, userAt, noteEl.hidden]);
    if (key === listKey) return;
    listKey = key;
    const visible = visiblePlaces();
    const filtered = hasFilters(state);
    const curated = !filtered && !showAll && !userAt;
    const shown = new Set(curated ? recommended : visible.map((p) => p.slug));

    // 有定位時依距離，否則維持編輯排序（推薦在前）
    const order = userAt ? nearest(places, userAt) : places.map((point) => ({ point, km: null }));
    const rows: HTMLElement[] = [];
    for (const { point, km } of order) {
      const li = itemBySlug.get(point.slug);
      if (!li) continue;
      li.hidden = !shown.has(point.slug);
      const kmEl = li.querySelector('[data-km]');
      const kmText = km === null ? '' : `${formatKm(km, t)}${DOT}`;
      if (kmEl && kmEl.textContent !== kmText) kmEl.textContent = kmText;
      // 因為御守或限定品而找到的，把品名列出來
      li.querySelector('.shrine-item__hits')?.remove();
      const hits = li.hidden ? [] : matchedItems(point, state.query);
      if (hits.length) {
        li.querySelector('.shrine-item__body')?.append(
          h(
            'span',
            { class: 'shrine-item__hits' },
            ...hits.slice(0, HITS_MAX).map((hit) => h('span', {}, h('b', {}, hit.typeLabel), hit.name)),
            hits.length > HITS_MAX && h('span', {}, t('還有 {0} 項', hits.length - HITS_MAX)),
          ),
        );
      }
      rows.push(li);
    }
    arrange(listEl, rows);

    countEl.textContent = curated
      ? t('先看這 {0} 間', recommended.length)
      : visible.length
        ? t(userAt ? '{0} 間，由近到遠' : '{0} 間', visible.length)
        : t('沒有符合的地點');
    moreEl.hidden = !curated;
    clearEl.hidden = !filtered && !showAll && !userAt;

    for (const btn of facetButtons) {
      const facet = btn.dataset.facet as FacetKey;
      const value = btn.dataset.value ?? 'all';
      const active = state[facet] === value;
      btn.setAttribute('aria-pressed', String(active));
      const count = facetCount(places, state, facet, value);
      btn.disabled = count === 0 && !active;
      const countSlot = btn.querySelector('[data-count]');
      if (countSlot) countSlot.textContent = String(count);
    }
    const city = places.find((p) => p.city === state.city)?.cityLabel;
    cityChip.hidden = !city;
    cityHint.hidden = Boolean(city) || noteEl.hidden === false;
    cityChip.textContent = city ? `${city} ✕` : '';
    cityChip.setAttribute('aria-label', city ? t('取消地區：{0}', city) : '');
  };

  function render(before: MapState | null): void {
    // 開關介紹時抽屜高度也不同，一起滑過去
    if (before) glide(() => renderNow(before));
    else renderNow(before);
  }

  function renderNow(before: MapState | null): void {
    const place = state.place ? (bySlug.get(state.place) ?? null) : null;
    const inDetail = Boolean(place);

    renderList();
    panel.classList.toggle('is-detail', inDetail);
    chipsEl.hidden = inDetail || state.view !== 'places';
    tabsEl.hidden = inDetail;
    placesEl.hidden = inDetail || state.view !== 'places';
    limitedEl.hidden = inDetail || state.view !== 'limited';
    detailEl.hidden = !inDetail;
    for (const tab of tabsEl.querySelectorAll<HTMLButtonElement>('[data-view]')) {
      tab.setAttribute('aria-pressed', String(tab.dataset.view === state.view));
    }

    const screenChanged =
      !before || before.place !== state.place || before.view !== state.view;
    if (screenChanged) {
      if (place) renderPlace(place);
      else detailEl.replaceChildren();
      if (isCompact.matches) {
        nearbyOpen = false;
        // 從「精選」點進來的，返回時要回到「精選」
        const returning = !place && picksReturn;
        if (place && !before?.place) picksReturn = picksOpen;
        if (!place) picksReturn = false;
        picksOpen = returning;
      }
      renderNearby(place);
      renderPicks();
      scrollEl.scrollTop = 0;
      if (before) {
        if (inDetail) {
          if (panel.dataset.sheet === 'peek' || isMobile.matches) setSheet('half');
          detailEl.querySelector<HTMLElement>('.shrine-place__title')?.focus({ preventScroll: true });
        } else {
          // 回到清單時，把焦點與捲動位置還給剛才點的那一項
          if (picksOpen && isMobile.matches) setSheet('peek');
          const from = picksOpen && pickOrigin
            ? pickOrigin
            : (state.view === 'limited' ? limitedList : listEl).querySelector<HTMLElement>(`[data-place="${before.place}"]`);
          pickOrigin = null;
          if (from && from.offsetParent) {
            from.focus({ preventScroll: true });
            from.scrollIntoView({ block: 'nearest' });
          }
        }
      }
    }
    mapView?.sync(before);
  }

  // ── 事件 ────────────────────────────────────────────────
  for (const btn of facetButtons) {
    btn.addEventListener('click', () => {
      const facet = btn.dataset.facet as FacetKey;
      const value = btn.dataset.value ?? 'all';
      messageEl.hidden = true;
      // 再點一次同一個 chip 就取消，不需要另外放「全部」
      update({ [facet]: state[facet] === value ? 'all' : value });
    });
  }

  cityChip.addEventListener('click', () => {
    messageEl.hidden = true;
    update({ city: 'all' });
    facetButtons[0]?.focus({ preventScroll: true });
  });

  searchEl.value = state.query;
  searchEl.addEventListener('input', () => {
    messageEl.hidden = true;
    update({ query: searchEl.value, view: 'places', place: null });
  });
  searchEl.addEventListener('focus', () => {
    if (isMobile.matches) setSheet('full');
  });
  searchEl.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    const first = listEl.querySelector<HTMLElement>('li:not([hidden]) [data-place]');
    if (!state.query.trim() || !first?.dataset.place) return;
    event.preventDefault();
    searchEl.blur();
    openPlace(first.dataset.place);
  });

  tabsEl.addEventListener('click', (event) => {
    const tab = (event.target as HTMLElement).closest<HTMLElement>('[data-view]');
    if (tab) update({ view: (tab.dataset.view ?? 'places') as MapViewName });
  });

  const openFromLink = (event: MouseEvent): void => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as HTMLElement).closest<HTMLElement>('[data-place]');
    if (!link?.dataset.place) return;
    event.preventDefault();
    if (picksEl.contains(link)) pickOrigin = link;
    openPlace(link.dataset.place);
  };
  // 滑過或用鍵盤走到清單項目時，地圖上同一間會亮起來
  const highlight = (event: Event): void => {
    const link = (event.target as HTMLElement).closest<HTMLElement>('[data-place]');
    mapView?.hover(link?.dataset.place ?? null);
  };
  for (const el of [scrollEl, nearbyEl, picksEl]) {
    el.addEventListener('click', openFromLink);
    el.addEventListener('pointerover', highlight);
    el.addEventListener('focusin', highlight);
    el.addEventListener('pointerleave', () => mapView?.hover(null));
  }

  moreEl.addEventListener('click', () => {
    showAll = true;
    renderList();
  });
  clearEl.addEventListener('click', () => {
    showAll = false;
    userAt = null;
    messageEl.hidden = true;
    searchEl.value = '';
    update({ ...EMPTY_FILTERS });
    mapView?.showUser(null);
    searchEl.focus({ preventScroll: true });
  });

  // ── 右側工具 ────────────────────────────────────────────
  const setNearby = (open: boolean): void => {
    nearbyOpen = open;
    renderNearby(state.place ? (bySlug.get(state.place) ?? null) : null);
  };
  nearbyToggle.addEventListener('click', () => setNearby(!nearbyOpen));
  byId('shrine-nearby-close').addEventListener('click', () => {
    setNearby(false);
    nearbyToggle.focus();
  });

  let sheetBeforePicks: Sheet = 'half';
  const setPicks = (open: boolean): void => {
    picksOpen = open;
    // 手機精選暫代地點清單，關掉時恢復原本高度。
    if (isMobile.matches) {
      if (open) {
        sheetBeforePicks = (panel.dataset.sheet ?? 'half') as Sheet;
        setSheet('peek');
      } else setSheet(sheetBeforePicks);
    }
    if (!isCompact.matches) store('shrine-picks', open ? 'on' : 'off');
    renderPicks();
    const target = open ? pickTabs.find((btn) => btn.dataset.pick === pickTab) : picksToggle;
    target?.focus({ preventScroll: true });
  };
  picksToggle.addEventListener('click', () => setPicks(!picksOpen));
  byId('shrine-picks-close').addEventListener('click', () => setPicks(false));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (state.place) return goBack();
    if (event.target === picksSearch && picksSearch.value) return;
    if (picksOpen && (isCompact.matches || picksEl.contains(document.activeElement))) setPicks(false);
  });
  for (const btn of pickTabs) btn.addEventListener('click', () => setPickTab(btn.dataset.pick as PickTab));
  picksAll.addEventListener('click', () => {
    if (isCompact.matches) setPicks(false);
    if (isMobile.matches) setSheet('half');
    update({ view: 'limited' });
    tabsEl.querySelector<HTMLButtonElement>('[data-view="limited"]')?.focus({ preventScroll: true });
  });

  // 工具列與設定各有一個開關；手機的工具列放不下，只留設定裡的
  const railToggle = byId<HTMLInputElement>('shrine-rail-toggle');
  const setRail = (on: boolean): void => {
    showRail = on;
    railEl.setAttribute('aria-pressed', String(on));
    railToggle.checked = on;
    mapView?.refresh();
  };
  setRail(showRail);
  const chooseRail = (on: boolean): void => {
    setRail(on);
    store('shrine-rail', on ? 'on' : 'off');
  };
  railEl.addEventListener('click', () => chooseRail(!showRail));
  railToggle.addEventListener('change', () => chooseRail(railToggle.checked));
  photoToggle.checked = showPhotos;
  photoToggle.addEventListener('change', () => {
    showPhotos = photoToggle.checked;
    store('shrine-photos', showPhotos ? 'on' : 'off');
    mapView?.refresh();
  });

  // 框線只是樣式，切換 class 就好，不必重畫地圖
  const levelToggle = byId<HTMLInputElement>('shrine-level-toggle');
  levelToggle.checked = stored('shrine-levels') !== 'off';
  panel.classList.toggle('has-levels', levelToggle.checked);
  levelToggle.addEventListener('change', () => {
    panel.classList.toggle('has-levels', levelToggle.checked);
    store('shrine-levels', levelToggle.checked ? 'on' : 'off');
  });

  const themeButtons = [...settingsEl.querySelectorAll<HTMLButtonElement>('[data-theme-value]')];
  const markTheme = (): void => {
    for (const btn of themeButtons)
      btn.setAttribute('aria-pressed', String(btn.dataset.themeValue === document.documentElement.dataset.theme));
  };
  markTheme();
  let chosenTheme = document.documentElement.dataset.theme;
  for (const btn of themeButtons) {
    btn.addEventListener('click', () => {
      const next = btn.dataset.themeValue ?? 'light';
      // 特效是非同步套用的，要和「最後選的」比，不能看畫面目前的狀態，否則連按時最後一下會被忽略
      if (next === chosenTheme) return;
      chosenTheme = next;
      switchTheme(btn, next, () => {
        document.documentElement.dataset.theme = next;
        store('portfolio-theme', next);
        markTheme();
        mapView?.setTheme();
      });
    });
  }
  const mcpCopy = byId<HTMLButtonElement>('shrine-mcp-copy');
  mcpCopy.addEventListener('click', async () => {
    const url = byId('shrine-mcp-url');
    try {
      await navigator.clipboard.writeText(url.textContent ?? '');
      mcpCopy.textContent = t('已複製');
    } catch {
      // 不能寫剪貼簿時選起來，讓人自己複製
      getSelection()?.selectAllChildren(url);
      mcpCopy.textContent = t('請長按複製');
    }
    setTimeout(() => (mcpCopy.textContent = t('複製')), 2000);
  });
  byId('shrine-settings-open').addEventListener('click', () => settingsEl.showModal());
  byId('shrine-settings-close').addEventListener('click', () => settingsEl.close());
  settingsEl.addEventListener('click', (event) => {
    // 點到視窗外的遮罩
    if (event.target === settingsEl) settingsEl.close();
  });

  let sayTimer: ReturnType<typeof setTimeout> | undefined;
  function say(text: string): void {
    clearTimeout(sayTimer);
    messageEl.textContent = text;
    messageEl.hidden = false;
    sayTimer = setTimeout(() => (messageEl.hidden = true), 8000);
  }
  nearEl.addEventListener('click', () => {
    if (!('geolocation' in navigator)) {
      say(t('這個瀏覽器不支援定位，請改搜尋地名或車站。'));
      return;
    }
    nearEl.disabled = true;
    say(t('定位中…'));
    const done = (): void => {
      nearEl.disabled = false;
    };
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        done();
        const at = { lat: coords.latitude, lng: coords.longitude };
        const [closest] = nearest(places, at);
        if (closest.km > NEARBY_LIMIT_KM) {
          say(t('最近的是{0}，離你約 {1}。到當地再用，現在先點地圖上的地區。', closest.point.nameZh, formatKm(closest.km, t)));
          return;
        }
        messageEl.hidden = true;
        userAt = at;
        update({ ...EMPTY_FILTERS, city: closest.point.city, view: 'places', place: null });
        searchEl.value = '';
        mapView?.showUser(at);
      },
      (error) => {
        done();
        say(
          error.code === error.PERMISSION_DENIED
            ? t('沒有定位權限。可以在瀏覽器設定開啟，或直接搜尋車站名稱。')
            : t('暫時抓不到位置，請稍後再試，或直接搜尋車站名稱。'),
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  });

  // ── 手機抽屜：拖曳或點把手切換三段高度 ─────────────────
  type Sheet = 'peek' | 'half' | 'full';
  function setSheet(next: Sheet, from?: number): void {
    glide(() => (panel.dataset.sheet = next), from);
    handleEl.setAttribute('aria-expanded', String(next !== 'peek'));
    // 抽屜拉高會蓋住「精選」，直接收掉，不留在底下
    if (next !== 'peek' && isMobile.matches && picksOpen) {
      picksOpen = false;
      renderPicks();
    }
  }
  /** 抽屜目前露出的高度（含動畫途中） */
  function sheetShown(): number {
    return panel.getBoundingClientRect().bottom - sheetEl.getBoundingClientRect().top;
  }
  /**
   * 執行會改變抽屜高度的動作，再用 transform 從原本的高度滑過去。
   * 不對 height 做動畫：那會每一格都重排、重畫整份清單，手機上會卡頓和破圖。
   */
  function glide(change: () => void, from?: number): void {
    if (gliding || !isMobile.matches) {
      change();
      return;
    }
    gliding = true;
    const start = from ?? sheetShown();
    sheetMove?.cancel();
    sheetEl.style.removeProperty('height');
    try {
      change();
    } finally {
      gliding = false;
    }
    const end = sheetEl.offsetHeight;
    if (Math.abs(end - start) < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // 變矮時先維持原高度往下滑，到位後才縮，底下才不會露出空白
    if (end < start) sheetEl.style.height = `${start}px`;
    const down = (px: number): Keyframe => ({ transform: `translateY(${px}px)` });
    const move = sheetEl.animate(end > start ? [down(end - start), down(0)] : [down(0), down(start - end)], {
      duration: 280,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
    sheetMove = move;
    move.onfinish = () => {
      if (sheetMove === move) sheetEl.style.removeProperty('height');
    };
  }
  // 把手、分頁列、介紹頂端的「返回／地圖／官網／分享」整條都能抓著拉
  const GRIP = '.shrine-sheet__handle, .shrine-tabs, .shrine-place__bar';
  let drag: { id: number; startY: number; from: number; max: number; to: number; moved: boolean } | null = null;
  let suppressClick = false;
  sheetEl.addEventListener('pointerdown', (event) => {
    suppressClick = false;
    if (!isMobile.matches || event.button || !(event.target as HTMLElement).closest(GRIP)) return;
    drag = { id: event.pointerId, startY: event.clientY, from: 0, max: 0, to: 0, moved: false };
  });
  // 掛在 window：滑鼠動得快時，接管前就已經離開抽屜
  window.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const dy = drag.startY - event.clientY;
    if (!drag.moved) {
      if (Math.abs(dy) <= 6) return;
      // 確定是拖曳才接管，單純點按鈕不受影響
      drag.moved = true;
      sheetEl.setPointerCapture(event.pointerId);
      // 先拉到最高再往下推，拖曳途中只移動、不重排內容
      drag.from = sheetShown();
      drag.max = panel.offsetHeight;
      sheetMove?.cancel();
      sheetEl.style.height = `${drag.max}px`;
    }
    drag.to = Math.min(drag.max, Math.max(72, drag.from + dy));
    sheetEl.style.transform = `translateY(${drag.max - drag.to}px)`;
  });
  const endDrag = (event: PointerEvent): void => {
    if (drag?.id !== event.pointerId) return;
    if (drag.moved) {
      suppressClick = event.type === 'pointerup';
      const ratio = drag.to / drag.max;
      sheetEl.style.removeProperty('transform');
      setSheet(ratio < 0.28 ? 'peek' : ratio < 0.6 ? 'half' : 'full', drag.to);
    }
    drag = null;
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  // 拖完放開時，手指底下的按鈕不算被點到
  sheetEl.addEventListener(
    'click',
    (event) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
  // 拉動時不要變成拖曳連結，或拖曳剛好移到滑鼠底下的照片
  sheetEl.addEventListener('dragstart', (event) => {
    if (drag) event.preventDefault();
  });
  handleEl.addEventListener('click', () => {
    const next: Record<string, Sheet> = { peek: 'half', half: 'full', full: 'peek' };
    setSheet(next[panel.dataset.sheet ?? 'half'] ?? 'half');
  });

  // ── 地圖 ────────────────────────────────────────────────
  interface MapView {
    sync: (before: MapState | null) => void;
    hover: (slug: string | null) => void;
    showUser: (at: LatLng | null) => void;
    /** 鐵路或照片開關改變後重畫 */
    refresh: () => void;
    setTheme: () => void;
  }

  const mapFailed = (): void => {
    noteEl.textContent = t('地圖底圖載入失敗。仍可搜尋地名、看清單與介紹，重新整理可再試一次。');
    noteEl.hidden = false;
    cityHint.hidden = true;
  };

  render(null);
  loadMap().catch(mapFailed);

  async function loadMap(): Promise<void> {
    const [maplibre] = await Promise.all([
      import(/* @vite-ignore */ maplibreModuleUrl) as Promise<typeof import('maplibre-gl')>,
      import('maplibre-gl/dist/maplibre-gl.css'),
    ]);
    maplibre.setWorkerUrl(maplibreWorkerUrl);

    /** 面板遮住的範圍，讓目標落在看得見的地圖中央。 */
    const padding = (): { top: number; right: number; bottom: number; left: number } => {
      // 橫放的手機：左側面板較窄，上下沒有多餘空間
      if (!isMobile.matches && panel.offsetHeight <= 500) return { top: 60, right: 145, bottom: 50, left: 400 };
      // 平板直放：面板較窄，地圖也只剩一半
      if (!isMobile.matches && isCompact.matches) return { top: 80, right: 110, bottom: 60, left: 430 };
      if (!isMobile.matches) {
        // 精選面板與最右側地區徽章之間要留出半個徽章的寬度。
        const right = picksEl.hidden || !widePicks.matches ? 180 : picksEl.offsetWidth + 72;
        return { top: 90, right, bottom: 60, left: 520 };
      }
      // 抽屜高度有轉場，直接用目標比例算，不量動畫中的值
      const share = panel.dataset.sheet === 'peek' ? 0.14 : state.place ? 0.52 : 0.46;
      // 下緣多留一段給授權標示，否則它會蓋住最南邊的圖釘
      const top = 150;
      const bottom = panel.offsetHeight * share + 58;
      // 螢幕很矮時等比縮小；留白超過畫面，地圖會退回世界全圖
      const scale = Math.min(1, (panel.offsetHeight * 0.8) / (top + bottom));
      // 左右要留到地區標記（以中心定位）的一半寬，才不會壓在按鈕底下
      return { top: top * scale, right: 135, bottom: bottom * scale, left: 62 };
    };
    const boundsOf = (points: LatLng[]): [[number, number], [number, number]] => {
      const lats = points.map((p) => p.lat);
      const lngs = points.map((p) => p.lng);
      return [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ];
    };

    /** 沒有條件時看東京到大阪；全日本一起放會小到什麼都看不清，其他地區縮小地圖就看得到。 */
    const overview = (): ShrinePoint[] => {
      const core = places.filter((p) => mainCities.includes(p.city));
      return state.view === 'places' && !hasFilters(state) && core.length ? core : mapPlaces();
    };

    const theme = (): 'light' | 'dark' => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
    const map: MapLibreMap = new maplibre.Map({
      container: 'shrine-map',
      style: STYLE_URL[theme()],
      bounds: boundsOf(overview()),
      fitBoundsOptions: { padding: padding(), maxZoom: 13 },
      attributionControl: false,
      dragRotate: false,
      // 3 倍螢幕只畫 2 倍：肉眼難分，像素少一半以上，移動時順得多
      pixelRatio: Math.min(window.devicePixelRatio, 2),
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    // OSM／OpenFreeMap 授權標示（ODbL 要求）
    map.addControl(new maplibre.AttributionControl({ compact: true }), 'bottom-right');
    // 預設就收成圖示，點了才展開；完整來源寫在設定裡。地圖每次換底圖都會自己展開，所以要一直看著
    const credit = panel.querySelector<HTMLElement>('.maplibregl-ctrl-attrib');
    let creditOpened = false;
    credit?.addEventListener('click', () => (creditOpened = true), true);
    if (credit) {
      new MutationObserver(() => {
        // 先確認有才移除：移除不存在的 class 也算一次變動，會無限觸發自己
        if (!creditOpened && credit.classList.contains('maplibregl-compact-show')) credit.classList.remove('maplibregl-compact-show');
      }).observe(credit, { attributeFilter: ['class'] });
    }
    byId('shrine-zoom-in').addEventListener('click', () => map.zoomIn());
    byId('shrine-zoom-out').addEventListener('click', () => map.zoomOut());

    let styleReady = false;
    map.on('error', () => {
      // 單張圖磚失敗不影響使用；只有整份底圖樣式載不到才提示
      if (!styleReady) mapFailed();
    });

    // ── 地區徽章（拉遠時）。擠在一起的地區先併成一個，點了放大再分開
    /** 剛點過的地區：鏡頭停在那裡時顯示圖釘而不是徽章 */
    let focusCity: string | null = null;
    /** 只移動地圖，不套用篩選。先前若篩選了別區，要解除才看得到這一區。 */
    const goToCity = (city: string): void => {
      messageEl.hidden = true;
      if (state.view === 'places' && state.city !== 'all' && state.city !== city) {
        update({ city: 'all' });
        clearTimeout(searchTimer);
      }
      fit(badgePlaces().filter((p) => p.city === city));
      // 移動開始時會先結束上一段移動並清掉 focusCity，所以在這之後才設定
      focusCity = city;
      layoutLabels();
    };
    /** 併在一起的徽章：列出裡面的地區讓人選，不必先放大再找一次 */
    const cityMenu = h('div', { class: 'shrine-citypick', role: 'group', 'aria-label': t('選地區') });
    cityMenu.hidden = true;
    panel.append(cityMenu);
    let menuFrom: HTMLElement | null = null;
    const closeCities = (): void => {
      cityMenu.hidden = true;
    };
    const chooseCity = (from: HTMLElement, cities: string[]): void => {
      menuFrom = from;
      cityMenu.replaceChildren(
        ...badges
          .filter((b) => cities.includes(b.city))
          .map((b) => {
            const count = badgePlaces().filter((p) => p.city === b.city).length;
            const btn = h('button', { type: 'button', class: 'shrine-chip' }, `${b.label} ${count}`);
            btn.addEventListener('click', () => {
              closeCities();
              goToCity(b.city);
            });
            return btn;
          }),
      );
      cityMenu.hidden = false;
      // 放在標記下方，但只用面板與右側按鈕之間看得到的範圍
      const frame = panel.getBoundingClientRect();
      const anchor = from.getBoundingClientRect();
      const left = isMobile.matches ? 8 : byId('shrine-sheet-scroll').getBoundingClientRect().right - frame.left + 12;
      const right = byId('shrine-tools').getBoundingClientRect().left - frame.left - 8;
      const top = isMobile.matches ? searchEl.closest('.shrine-controls')!.getBoundingClientRect().bottom - frame.top + 8 : 8;
      const bottom = isMobile.matches ? sheetEl.getBoundingClientRect().top - frame.top - 8 : frame.height - 8;
      cityMenu.style.maxWidth = `${Math.min(270, right - left)}px`;
      const { offsetWidth: width, offsetHeight: height } = cityMenu;
      const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(value, max));
      cityMenu.style.left = `${clamp(anchor.left - frame.left + anchor.width / 2 - width / 2, left, right - width)}px`;
      cityMenu.style.top = `${clamp(anchor.bottom - frame.top + 6, top, bottom - height)}px`;
      cityMenu.querySelector('button')?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', (event) => {
      if (!cityMenu.contains(event.target as Node)) closeCities();
    });
    cityMenu.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      closeCities();
      menuFrom?.focus();
    });
    map.on('zoomstart', closeCities);
    // 選了一個地區後拉遠，其他地區仍要在，才能直接點過去
    const badgePlaces = (): ShrinePoint[] =>
      state.view === 'limited' ? mapPlaces() : places.filter((p) => matches(p, { ...state, city: 'all' }));
    const badges = known.cities.flatMap((city) => {
      const inCity = places.filter((p) => p.city === city);
      if (!inCity.length) return [];
      const at: [number, number] = [
        inCity.reduce((sum, p) => sum + p.lng, 0) / inCity.length,
        inCity.reduce((sum, p) => sum + p.lat, 0) / inCity.length,
      ];
      const el = h('button', { type: 'button', class: 'shrine-badge' });
      const badge = { city, label: inCity[0].cityLabel, at, el, merged: [city] };
      el.addEventListener('click', () => {
        if (isCompact.matches && picksOpen) setPicks(false);
        if (badge.merged.length > 1) chooseCity(el, badge.merged);
        else goToCity(city);
      });
      new maplibre.Marker({ element: el, anchor: 'center' }).setLngLat(at).addTo(map);
      return [badge];
    });
    /** 徽章大小用字寬算，不必先放進畫面量；合併要試很多種組合 */
    let badgeFonts: { text: string; count: string; extra: number; height: number } | null = null;
    const textWidth = document.createElement('canvas').getContext('2d')!;
    const badgeWidth = (label: string, count: number): number => {
      if (!badgeFonts) {
        const { el } = badges[0];
        el.replaceChildren(`${badges[0].label} `, h('b', {}, '0'));
        const css = getComputedStyle(el);
        const bold = getComputedStyle(el.lastElementChild!);
        const px = (value: string): number => parseFloat(value) || 0;
        badgeFonts = {
          text: `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`,
          count: `${bold.fontWeight} ${bold.fontSize} ${bold.fontFamily}`,
          extra: px(css.paddingLeft) + px(css.paddingRight) + px(css.borderLeftWidth) * 2 + px(bold.marginLeft),
          height: px(css.minHeight) || px(css.fontSize) * 1.5 + px(css.paddingTop) * 2,
        };
      }
      textWidth.font = badgeFonts.text;
      const width = textWidth.measureText(`${label} `).width;
      textWidth.font = badgeFonts.count;
      return width + textWidth.measureText(String(count)).width + badgeFonts.extra;
    };
    const layoutBadges = (): void => {
      const counts = new Map<string, number>();
      for (const p of badgePlaces()) counts.set(p.city, (counts.get(p.city) ?? 0) + 1);
      const boxes = badges
        .filter((b) => counts.has(b.city))
        .map((b) => ({ b, cities: [b.city], total: counts.get(b.city)!, at: map.project(b.at) }))
        .sort((a, b) => b.total - a.total);
      const text = (box: (typeof boxes)[number]): string => (box.cities.length > 1 ? t('{0}一帶', box.b.label) : box.b.label);
      const half = (box: (typeof boxes)[number]): number => badgeWidth(text(box), box.total) / 2;
      const merge = (): boolean => {
        for (const [i, a] of boxes.entries())
          for (const c of boxes.slice(i + 1))
            if (Math.abs(a.at.x - c.at.x) < half(a) + half(c) + 4 && Math.abs(a.at.y - c.at.y) < badgeFonts!.height + 4) {
              a.cities.push(...c.cities);
              a.total += c.total;
              boxes.splice(boxes.indexOf(c), 1);
              return true;
            }
        return false;
      };
      while (merge());
      const shown = new Map(boxes.map((box) => [box.b, box]));
      for (const badge of badges) {
        const box = shown.get(badge);
        badge.el.classList.toggle('is-hidden', !box);
        badge.merged = box?.cities ?? [badge.city];
        if (!box) continue;
        badge.el.replaceChildren(`${text(box)} `, h('b', {}, String(box.total)));
        badge.el.setAttribute('aria-label', t(box.cities.length > 1 ? '選擇{1} {0} 間' : '前往{1} {0} 間', box.total, text(box)));
        badge.el.classList.toggle('is-selected', state.view === 'places' && box.cities.includes(state.city));
      }
    };

    // ── 圖釘。清單已提供等價的鍵盤操作，圖釘不佔 Tab 停留點
    const pins = places.map((point) => {
      const pin = h('span', { class: `shrine-glyph is-${point.kind}` });
      const label = h('span', { class: 'shrine-pin__label' }, point.nameZh);
      const el = h(
        'button',
        { type: 'button', class: 'shrine-pin', 'data-level': point.level, tabindex: '-1', 'aria-label': point.nameZh },
        pin,
        label,
      );
      el.addEventListener('click', () => openPlace(point.slug));
      const marker = new maplibre.Marker({ element: el, anchor: 'center' }).setLngLat([point.lng, point.lat]);
      return { point, el, label, marker, onMap: false, width: 0, r: 13 };
    });
    /** 只把畫面附近的圖釘放上地圖；掛著的每一個在地圖移動時每一格都要更新位置 */
    const placePins = (): void => {
      const far = panel.classList.contains('is-far');
      const { width, height } = mapSize;
      for (const pin of pins) {
        let show = !far && !pin.el.classList.contains('is-hidden');
        if (show && pin.point.slug !== state.place) {
          const { x, y } = map.project([pin.point.lng, pin.point.lat]);
          show = x > -width / 2 && x < width * 1.5 && y > -height / 2 && y < height * 1.5;
        }
        if (show === pin.onMap) continue;
        pin.onMap = show;
        if (show) pin.marker.addTo(map);
        else pin.marker.remove();
      }
    };
    const mapSize = { width: map.getContainer().clientWidth, height: map.getContainer().clientHeight };
    map.on('resize', () => {
      mapSize.width = map.getContainer().clientWidth;
      mapSize.height = map.getContainer().clientHeight;
    });

    /**
     * 要不要用地區徽章代替圖釘。點了或篩選了地區後，一定要看得到那一區的地點（東北、北海道
     * 很大，整區入鏡時仍低於門檻）；再縮得更遠才換回徽章，方便改點別區。
     */
    const isFar = (): boolean => {
      if (state.place) return false;
      const zoom = map.getZoom();
      const city = focusCity ?? (state.city === 'all' ? null : state.city);
      if (zoom >= CITY_BADGE_ZOOM || !city) return zoom < CITY_BADGE_ZOOM;
      // 縮放途中每一格都會問，同一段移動只算一次
      if (wholeCity?.city !== city) {
        const inCity = places.filter((p) => p.city === city);
        wholeCity = { city, zoom: map.cameraForBounds(boundsOf(inCity), { padding: padding() })?.zoom ?? CITY_BADGE_ZOOM };
      }
      return zoom < wholeCity.zoom - 0.5;
    };
    let wholeCity: { city: string; zoom: number } | null = null;
    map.on('movestart', () => (wholeCity = null));

    /**
     * 照片與標籤避讓：重要的先放。照片放得下才換成照片，否則維持小圖釘；
     * 標籤右邊放不下試左邊，都不行就不顯示。拉近後自然會越來越多。
     */
    const layoutLabels = (): void => {
      const far = isFar();
      panel.classList.toggle('is-far', far);
      placePins();
      if (far) {
        layoutBadges();
        return;
      }
      const small = map.getZoom() < SMALL_PIN_ZOOM;
      panel.classList.toggle('is-small', small);
      type Box = [number, number, number, number];
      const taken = new Map<string, Box>();
      const free = (slug: string, box: Box): boolean =>
        [...taken].every(
          ([key, t]) => key === slug || box[0] > t[2] || box[2] < t[0] || box[1] > t[3] || box[3] < t[1],
        );
      const around = (x: number, y: number, r: number): Box => [x - r, y - r, x + r, y + r];
      const rank = (slug: string): number => (slug === state.place ? 0 : recommended.includes(slug) ? 1 : 2);
      const active = pins
        .filter((p) => p.onMap)
        .sort((a, b) => rank(a.point.slug) - rank(b.point.slug))
        .map((p) => ({ p, at: map.project([p.point.lng, p.point.lat]) }));
      for (const { p, at } of active) taken.set(p.point.slug, around(at.x, at.y, small ? 8 : 13));
      for (const { p, at } of active) {
        const { slug, photo } = p.point;
        const selected = slug === state.place;
        const box = around(at.x, at.y, PHOTO_RADIUS);
        const withPhoto = Boolean(photo) && showPhotos && (selected || free(slug, box));
        if (withPhoto) {
          taken.set(slug, box);
          if (!p.el.querySelector('img')) p.el.prepend(h('img', { src: shrineThumb(slug), alt: '', decoding: 'async' }));
        }
        p.r = withPhoto ? PHOTO_RADIUS : 13;
        p.el.classList.toggle('has-photo', withPhoto);
      }
      // 寬度先一次量完再改樣式，交錯進行會讓瀏覽器每個圖釘都重排一次
      const widths = active.map(({ p }) => p.width || p.label.offsetWidth);
      for (const [i, { p, at }] of active.entries()) {
        const { slug } = p.point;
        p.width = widths[i];
        const near = p.r + 2;
        const right: Box = [at.x + near, at.y - 10, at.x + near + p.width, at.y + 10];
        const left: Box = [at.x - near - p.width, at.y - 10, at.x - near, at.y + 10];
        const spot = [right, left].find((b) => free(slug, b));
        p.el.classList.toggle('has-label', Boolean(spot) || slug === state.place);
        p.el.classList.toggle('is-left', spot === left);
        if (spot) taken.set(`${slug}:label`, spot);
      }
    };
    map.on('moveend', () => {
      layoutLabels();
      if (panel.classList.contains('is-far')) focusCity = null;
    });
    let pinsAt = 0;
    map.on('move', () => {
      if (performance.now() - pinsAt < 200) return;
      pinsAt = performance.now();
      placePins();
    });
    // 縮放途中只切換徽章／圖釘，標籤等停下來再排
    map.on('zoom', () => {
      if (panel.classList.contains('is-far') !== isFar()) layoutLabels();
      if (map.getZoom() >= RAIL_ZOOM && !map.getSource('shrine-rail')) drawRail();
    });

    // ── 鐵路與車站。資料由 scripts/build-shrine-rail.mjs 產生
    const drawRail = (): void => {
      if (!styleReady) return;
      const light = theme() === 'light';
      const ink = light ? '#3b4048' : '#e4e6ea';
      const halo = light ? '#ffffff' : '#17181b';
      const font = ['Noto Sans Regular'];
      if (showRail && !map.getSource('shrine-shinkansen')) {
        // 線畫在底圖文字下面，地名才讀得到
        const { layers } = map.getStyle();
        const beneath = layers.slice(layers.findLastIndex((l) => l.type !== 'symbol') + 1)[0]?.id;
        map.addSource('shrine-shinkansen', { type: 'geojson', data: '/shrine-map/shinkansen.json' });
        map.addLayer(
          {
            id: 'shrine-shinkansen',
            type: 'line',
            source: 'shrine-shinkansen',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1.2, 9, 2.5, 15, 5],
              'line-opacity': 0.75,
            },
          },
          beneath,
        );
        map.addLayer({
          id: 'shrine-shinkansen-name',
          type: 'symbol',
          source: 'shrine-shinkansen',
          minzoom: 6.5,
          layout: {
            'symbol-placement': 'line',
            'symbol-spacing': 420,
            'text-field': ['get', 'name'],
            'text-font': font,
            'text-size': 11,
          },
          paint: { 'text-color': ink, 'text-halo-color': halo, 'text-halo-width': 1.5 },
        });
      }
      if (showRail && map.getZoom() >= RAIL_ZOOM && !map.getSource('shrine-rail')) {
        map.addSource('shrine-rail', { type: 'geojson', data: '/shrine-map/rail.json' });
        const isLine = ['==', ['get', 't'], 'line'] as ['==', ['get', string], string];
        const isStation = ['==', ['get', 't'], 'station'] as ['==', ['get', string], string];
        map.addLayer(
          {
            id: 'shrine-rail-line',
            type: 'line',
            source: 'shrine-rail',
            minzoom: RAIL_ZOOM,
            filter: isLine,
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.8, 9, 1.1, 12, 2, 15, 4],
              'line-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 12, 0.8],
            },
          },
          'shrine-shinkansen',
        );
        map.addLayer({
          id: 'shrine-rail-name',
          type: 'symbol',
          source: 'shrine-rail',
          minzoom: 13,
          filter: isLine,
          layout: {
            'symbol-placement': 'line',
            'symbol-spacing': 320,
            'text-field': ['get', 'name'],
            'text-font': font,
            'text-size': 11,
          },
          paint: { 'text-color': ink, 'text-halo-color': halo, 'text-halo-width': 1.5 },
        });
        map.addLayer({
          id: 'shrine-station',
          type: 'circle',
          source: 'shrine-rail',
          minzoom: 11,
          // 拉遠時只留多線交會的大站
          filter: ['all', isStation, ['>=', ['get', 'n'], ['step', ['zoom'], 4, 12, 2, 12.8, 1]]],
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 2.5, 15, 5.5],
            'circle-color': halo,
            'circle-stroke-color': ink,
            'circle-stroke-width': 1.5,
          },
        });
        map.addLayer({
          id: 'shrine-station-name',
          type: 'symbol',
          source: 'shrine-rail',
          minzoom: 12,
          filter: ['all', isStation, ['>=', ['get', 'n'], ['step', ['zoom'], 5, 13, 2, 13.6, 1]]],
          layout: {
            'text-field': ['get', 'name'],
            'text-font': font,
            'text-size': ['interpolate', ['linear'], ['zoom'], 12, 11, 15, 13],
            'text-anchor': 'top',
            'text-offset': [0, 0.6],
            'symbol-sort-key': ['-', 0, ['get', 'n']],
          },
          paint: { 'text-color': ink, 'text-halo-color': halo, 'text-halo-width': 1.6 },
        });
      }
      for (const id of RAIL_LAYERS)
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', showRail ? 'visible' : 'none');
    };
    // 點車站：列出經過的路線
    map.on('click', 'shrine-station', (event: MapLayerMouseEvent) => {
      const props = event.features?.[0]?.properties as { name: string; lines: string } | undefined;
      if (!props) return;
      if (isCompact.matches && picksOpen) setPicks(false);
      new maplibre.Popup({ closeButton: false, maxWidth: '260px' })
        .setLngLat(event.lngLat)
        .setDOMContent(h('div', { class: 'shrine-station' }, h('strong', {}, t('{0}站', props.name)), h('p', {}, props.lines)))
        .addTo(map);
    });
    map.on('mouseenter', 'shrine-station', () => (map.getCanvas().style.cursor = 'pointer'));
    map.on('mouseleave', 'shrine-station', () => (map.getCanvas().style.cursor = ''));
    map.on('style.load', () => {
      styleReady = true;
      noteEl.hidden = true;
      drawRail();
    });

    // ── 鏡頭。不設 essential，系統開「減少動態」時會直接跳到定位
    const fit = (points: LatLng[], maxZoom = 13.5): void => {
      if (points.length) map.fitBounds(boundsOf(points), { padding: padding(), maxZoom, duration: 900 });
    };
    let searchTimer: ReturnType<typeof setTimeout> | undefined;
    const moveCamera = (before: MapState | null): void => {
      clearTimeout(searchTimer);
      const place = state.place ? bySlug.get(state.place) : undefined;
      if (place) {
        if (before?.place === state.place) return;
        // 用 fitBounds 而非 flyTo+offset：後者在「減少動態」下會忽略 offset，地點被面板蓋住
        fit([place], Math.max(map.getZoom(), 14));
        return;
      }
      // 從介紹返回清單時保留目前視野，不把人甩回全景
      if (before?.place) return;
      const same =
        before &&
        before.view === state.view &&
        before.city === state.city &&
        before.kind === state.kind &&
        before.theme === state.theme &&
        before.query === state.query;
      if (same) return;
      const typing = before !== null && before.query !== state.query;
      searchTimer = setTimeout(() => {
        focusCity = null;
        fit(overview());
      }, typing ? 350 : 0);
    };

    const sync = (before: MapState | null): void => {
      const onMap = mapPlaces();
      for (const { point, el } of pins) {
        // 從「附近順遊」跳到不符篩選的地點時，選中的那一間仍要看得到
        el.classList.toggle('is-hidden', !onMap.includes(point) && point.slug !== state.place);
        el.classList.toggle('is-selected', point.slug === state.place);
      }
      layoutLabels();
      moveCamera(before);
    };

    const userEl = h('div', { class: 'shrine-user', role: 'img', 'aria-label': t('你的位置') });
    const userMarker = new maplibre.Marker({ element: userEl });

    mapView = {
      sync,
      refresh: () => {
        drawRail();
        layoutLabels();
      },
      setTheme: () => {
        styleReady = false;
        // 新底圖載入前先藏起舊的，載好再淡入，避免閃一下
        const canvas = map.getCanvas();
        canvas.classList.add('is-changing');
        const show = (): void => canvas.classList.remove('is-changing');
        map.once('idle', show);
        setTimeout(show, 2500);
        map.setStyle(STYLE_URL[theme()], { diff: false });
      },
      hover: (slug) => {
        for (const { point, el } of pins) el.classList.toggle('is-hover', point.slug === slug);
      },
      showUser: (at) => {
        if (!at) {
          userMarker.remove();
          return;
        }
        userMarker.setLngLat([at.lng, at.lat]).addTo(map);
        fit([at, ...nearest(places, at).slice(0, 4).map((n) => n.point)], 15);
      },
    };
    // 地圖載入前使用者可能已經篩選、或從分享連結直接開到某一間
    sync(null);
    if (userAt) mapView.showUser(userAt);
  }
}
