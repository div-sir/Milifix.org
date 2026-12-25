// 神社地圖的畫面與互動。狀態只有一份（MapState），網址是它的序列化結果；
// 任何操作都走 update() → render()，清單、面板與地圖不會各說各話。
//
// 清單由 Astro 直接輸出，地圖載入失敗時搜尋、篩選與介紹仍可用。
//
// 與 trip-report 相同作法：maplibre-gl 從 public/vendor 載入（不進 bundle、
// 不吃 performance budget），CSS 動態 import，樣式用 OpenFreeMap（免 key）。
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import {
  EMPTY_FILTERS,
  directionsUrl,
  distanceKm,
  facetCount,
  formatKm,
  hasFilters,
  matches,
  nearest,
  parseState,
  serializeState,
} from '../lib/shrine-map-state';
import { currentItems, japanToday, limitedStatus, periodText } from '../lib/limited-items';
import type { FacetKey, KnownValues, LatLng, MapRoute, MapState, MapViewName, ShrinePoint } from '../lib/shrine-map-state';

const maplibreModuleUrl = '/vendor/maplibre-gl/maplibre-gl.mjs';
const maplibreWorkerUrl = '/vendor/maplibre-gl/maplibre-gl-worker.mjs';

const STYLE_URL: Record<'dark' | 'light', string> = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  light: 'https://tiles.openfreemap.org/styles/positron',
};

/** 低於這個縮放層級，圖釘會疊成一團，改顯示城市徽章。 */
const CITY_BADGE_ZOOM = 8.5;
/** 超過這個距離，「離我最近」對行程沒有意義。 */
const NEARBY_LIMIT_KM = 60;
/** 低於這個層級圖釘縮成小圓點，整座城市才看得出分布。 */
const SMALL_PIN_ZOOM = 11.3;
const MOBILE_QUERY = '(max-width: 900px)';

interface LimitedEntry {
  id: string;
  place: string;
  typeLabel: string;
  title: string;
  summary: string;
  start: string;
  end?: string;
  priceYen?: number;
  sourceUrl: string;
}

type Child = Node | string | null | undefined | false;

/** 去掉條件式留下的 null／false，否則 DOM 會把它們印成文字。 */
const present = (children: Child[]): (Node | string)[] =>
  children.filter((c): c is Node | string => Boolean(c));

const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  el.append(...present(children));
  return el;
};

const externalLink = (href: string, className: string, text: string): HTMLAnchorElement =>
  h('a', { href, class: className, target: '_blank', rel: 'noopener noreferrer' }, text);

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

/** 用 Meta tokenless oEmbed 把熱門貼文直接嵌進介紹；失敗保留連結。 */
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
    await loadThreadsEmbedScript();
    const w = window as unknown as { instgrm?: { Embeds?: { process?: () => void } } };
    w.instgrm?.Embeds?.process?.();
  } catch {
    // 保留原本的 Threads 連結
  }
};

export function initShrineMapClient(): void {
  const byId = <T extends HTMLElement = HTMLElement>(id: string): T => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`shrine map: missing #${id}`);
    return el as T;
  };

  const { limited, places, routes, recommended, themeLabels, wishThemes } = JSON.parse(
    byId('shrine-map-data').textContent || '{}',
  ) as {
    limited: LimitedEntry[];
    places: ShrinePoint[];
    routes: MapRoute[];
    recommended: string[];
    themeLabels: Record<string, string>;
    wishThemes: string[];
  };
  const bySlug = new Map(places.map((p) => [p.slug, p]));
  const stopsOf = (route: MapRoute): ShrinePoint[] =>
    route.stops.map((slug) => bySlug.get(slug)).filter((p) => p !== undefined);

  const panel = byId('shrine-map-panel');
  const searchEl = byId<HTMLInputElement>('shrine-search');
  const chipsEl = byId('shrine-chips');
  const tabsEl = byId('shrine-tabs');
  const placesEl = byId('shrine-places');
  const limitedEl = byId('shrine-limited');
  const routesEl = byId('shrine-routes');
  const detailEl = byId('shrine-detail');
  const scrollEl = byId('shrine-sheet-scroll');
  const listEl = byId('shrine-list');
  const countEl = byId('shrine-count');
  const clearEl = byId('shrine-clear');
  const nearEl = byId<HTMLButtonElement>('shrine-near');
  const moreEl = byId('shrine-more');
  const messageEl = byId('shrine-message');
  const noteEl = byId('shrine-map-note');
  const handleEl = byId('shrine-sheet-handle');
  const facetButtons = [...chipsEl.querySelectorAll<HTMLButtonElement>('[data-facet]')];
  const itemBySlug = new Map(
    [...listEl.querySelectorAll<HTMLLIElement>('li')].map((li) => [li.dataset.slug ?? '', li]),
  );
  const isMobile = window.matchMedia(MOBILE_QUERY);

  const known: KnownValues = {
    cities: [...new Set(places.map((p) => p.city))],
    kinds: [...new Set(places.map((p) => p.kind))],
    themes: Object.keys(themeLabels),
    places: places.map((p) => p.slug),
    routes: routes.map((r) => r.id),
  };

  let state = parseState(location.search, location.hash, known);
  let showAll = false;
  let userAt: LatLng | null = null;
  let mapView: MapView | null = null;

  // 期限以日本當天計算；頁面久沒重新部署，過期的也會自己消失
  const today = japanToday();
  const current = currentItems(limited, today);
  const limitedSlugs = new Set(current.map(({ item }) => item.place));
  const limitedList = byId('shrine-limited-list');
  const limitedRows = new Map(
    [...limitedList.querySelectorAll<HTMLLIElement>('[data-limited]')].map((li) => [li.dataset.limited, li]),
  );
  limitedList.replaceChildren(
    ...current.flatMap(({ item, status }) => {
      const li = limitedRows.get(item.id);
      const slot = li?.querySelector<HTMLElement>('[data-status]');
      if (!li || !slot) return [];
      slot.textContent = status.label;
      slot.classList.toggle('is-active', status.state === 'active');
      return [li];
    }),
  );
  byId('shrine-limited-count').textContent = current.length ? String(current.length) : '';
  byId('shrine-limited-empty').hidden = current.length > 0;
  const activeCount = current.filter(({ status }) => status.state === 'active').length;
  if (current.length) {
    byId('shrine-limited-title').textContent = [
      activeCount && `現在可領 ${activeCount} 項`,
      current.length > activeCount && `即將開始 ${current.length - activeCount} 項`,
    ]
      .filter(Boolean)
      .join('，');
  }

  /** 地圖上該出現的地點：限定分頁只看有限定品的，其餘依篩選。 */
  const mapPlaces = (): ShrinePoint[] =>
    state.view === 'limited' ? places.filter((p) => limitedSlugs.has(p.slug)) : visiblePlaces();
  const visiblePlaces = (): ShrinePoint[] => places.filter((p) => matches(p, state));
  const activeRoute = (): MapRoute | null => routes.find((r) => r.id === state.route) ?? null;

  // ── 狀態更新 ────────────────────────────────────────────
  /** push：開啟地點或路線，手機返回鍵要能關掉它。其他改動只更新網址。 */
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
    if (state.place !== slug) update({ place: slug }, true);
  };
  const goBack = (): void => {
    const depth = (history.state as { shrineDepth?: number } | null)?.shrineDepth ?? 0;
    if (depth > 0) history.back();
    else update(state.place ? { place: null } : { route: null });
  };

  window.addEventListener('popstate', () => {
    const before = state;
    state = parseState(location.search, location.hash, known);
    searchEl.value = state.query;
    render(before);
  });

  // ── 面板內容 ────────────────────────────────────────────
  const backButton = (): HTMLButtonElement => {
    const btn = h('button', { type: 'button', class: 'shrine-textbtn shrine-place__back' }, '← 返回');
    btn.addEventListener('click', goBack);
    return btn;
  };

  const shareButton = (title: string): HTMLButtonElement => {
    const btn = h('button', { type: 'button', class: 'shrine-btn' }, '分享');
    btn.addEventListener('click', async () => {
      const url = location.href;
      try {
        if (isMobile.matches && navigator.share) {
          await navigator.share({ title, url });
          return;
        }
        await navigator.clipboard.writeText(url);
        btn.textContent = '已複製連結';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        btn.textContent = '無法複製，請用網址列';
      }
      setTimeout(() => (btn.textContent = '分享'), 2000);
    });
    return btn;
  };

  /** 清單外的地點連結（附近、路線站點）：一般點擊留在地圖，開新分頁仍到單間頁。 */
  const placeLink = (p: ShrinePoint, lead: Node, meta: string): HTMLAnchorElement =>
    h(
      'a',
      { class: 'shrine-item', href: `/zh/shrine-map/${p.slug}`, 'data-place': p.slug },
      lead,
      h(
        'span',
        { class: 'shrine-item__body' },
        h('span', { class: 'shrine-item__name' }, p.nameZh),
        h('span', { class: 'shrine-item__meta' }, meta),
      ),
    );

  const glyph = (p: ShrinePoint): HTMLElement =>
    h('span', { class: `shrine-glyph is-${p.kind}`, 'aria-hidden': 'true' });

  const renderPlace = (p: ShrinePoint): void => {
    const nearby = nearest(
      places.filter((o) => o.slug !== p.slug && o.city === p.city),
      p,
    ).slice(0, 3);
    const themeText = (wish: boolean): string =>
      p.themes
        .filter((t) => wishThemes.includes(t) === wish)
        .map((t) => themeLabels[t])
        .join('、');
    const fact = (term: string, text: string): Child[] => (text ? [h('dt', {}, term), h('dd', {}, text)] : []);
    const limitedHere = current
      .filter(({ item }) => item.place === p.slug)
      .map(({ item }) =>
        h(
          'div',
          { class: 'shrine-place__limited' },
          h('strong', {}, `${item.typeLabel}｜${item.title}`),
          h('span', {}, item.summary),
          h(
            'span',
            { class: 'shrine-item__meta' },
            `${limitedStatus(item, today).label}・${periodText(item)}${item.priceYen ? `・¥${item.priceYen.toLocaleString('en-US')}` : ''}`,
          ),
          externalLink(item.sourceUrl, 'shrine-place__official', '看公告來源'),
        ),
      );
    const nearbyList = h('ul', { class: 'shrine-list' });
    for (const { point, km } of nearby) {
      nearbyList.append(h('li', {}, placeLink(point, glyph(point), `直線 ${formatKm(km)}・${point.area}`)));
    }

    detailEl.replaceChildren(
      ...present([
      backButton(),
      h('p', { class: 'shrine-place__meta' }, `${p.cityLabel}・${p.area}・${p.kindLabel}`),
      h('h2', { class: 'shrine-place__title', tabindex: '-1' }, p.nameZh),
      h('p', { class: 'shrine-place__ja', lang: 'ja' }, p.nameJa),
      h('p', { class: 'shrine-place__why' }, p.whyGo),
      h(
        'div',
        { class: 'shrine-actions' },
        externalLink(directionsUrl([p]), 'shrine-btn is-primary', '帶我去'),
        h('a', { class: 'shrine-btn', href: `/zh/shrine-map/${p.slug}` }, '完整介紹'),
        shareButton(p.nameZh),
      ),
      ...limitedHere,
      h(
        'dl',
        { class: 'shrine-place__facts' },
        ...fact('怎麼去', `${p.nearestStation}，步行約 ${p.walkMinutes} 分鐘`),
        ...fact('留多久', `${p.stayMinutes[0]}–${p.stayMinutes[1]} 分鐘`),
        ...fact('求什麼', themeText(true)),
        ...fact('特色', themeText(false)),
        ...fact('看什麼', p.highlights.join('、')),
        ...fact('怎麼拜', p.kind === 'temple' ? '合掌默禱，不拍手' : '二拜、二拍手、合掌祈願、一拜'),
      ),
      p.note && h('p', { class: 'shrine-place__note' }, p.note),
      p.officialUrl && externalLink(p.officialUrl, 'shrine-place__official', '官方網站（開放時間以此為準）'),
      h('h3', { class: 'shrine-place__sub' }, '附近順遊'),
      nearbyList,
      ]),
    );

    if (p.threadsUrl) {
      const url = p.threadsUrl;
      const embed = h(
        'div',
        { class: 'shrine-place__embed' },
        externalLink(url, 'shrine-place__official', '在 Threads 開啟熱門貼文'),
      );
      detailEl.append(h('h3', { class: 'shrine-place__sub' }, '熱門貼文'), embed);
      // 捲到附近才向 Threads 要內容，只看介紹的人不必等第三方
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          observer.disconnect();
          void embedThreadsPost(url, embed);
        },
        { root: scrollEl, rootMargin: '200px 0px' },
      );
      observer.observe(embed);
    }
  };

  const renderRoute = (route: MapRoute): void => {
    const stops = stopsOf(route);
    const list = h('ol', { class: 'shrine-list shrine-stops' });
    stops.forEach((p, i) => {
      const next = stops[i + 1];
      list.append(
        h(
          'li',
          {},
          placeLink(
            p,
            h('span', { class: 'shrine-stopnum', 'aria-hidden': 'true' }, String(i + 1)),
            `${p.nearestStation}・停留 ${p.stayMinutes[0]}–${p.stayMinutes[1]} 分`,
          ),
          next && h('p', { class: 'shrine-stops__leg' }, `到下一站直線 ${formatKm(distanceKm(p, next))}`),
        ),
      );
    });
    detailEl.replaceChildren(
      backButton(),
      h('p', { class: 'shrine-place__meta' }, `${route.cityLabel}・${stops.length} 站`),
      h('h2', { class: 'shrine-place__title', tabindex: '-1' }, route.title),
      h('p', { class: 'shrine-place__why' }, route.description),
      h(
        'div',
        { class: 'shrine-actions' },
        externalLink(directionsUrl(stops), 'shrine-btn is-primary', '用 Google 地圖走這條'),
        shareButton(route.title),
      ),
      list,
      h('p', { class: 'shrine-place__note' }, '地圖虛線只表示順序，實際交通請看 Google 地圖。'),
    );
  };

  const renderList = (): void => {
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
      if (kmEl) kmEl.textContent = km === null ? '' : `${formatKm(km)}・`;
      rows.push(li);
    }
    listEl.append(...rows);

    countEl.textContent = curated
      ? `先看這 ${recommended.length} 間`
      : visible.length
        ? `${visible.length} 間${userAt ? '，由近到遠' : ''}`
        : '沒有符合的地點';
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
  };

  function render(before: MapState | null): void {
    const place = state.place ? (bySlug.get(state.place) ?? null) : null;
    const route = activeRoute();
    const inDetail = Boolean(place || route);

    renderList();
    panel.classList.toggle('is-detail', inDetail);
    chipsEl.hidden = inDetail || state.view !== 'places';
    tabsEl.hidden = inDetail;
    placesEl.hidden = inDetail || state.view !== 'places';
    limitedEl.hidden = inDetail || state.view !== 'limited';
    routesEl.hidden = inDetail || state.view !== 'routes';
    detailEl.hidden = !inDetail;
    for (const tab of tabsEl.querySelectorAll<HTMLButtonElement>('[data-view]')) {
      tab.setAttribute('aria-pressed', String(tab.dataset.view === state.view));
    }

    const screenChanged =
      !before || before.place !== state.place || before.route !== state.route || before.view !== state.view;
    if (screenChanged) {
      if (place) renderPlace(place);
      else if (route) renderRoute(route);
      else detailEl.replaceChildren();
      scrollEl.scrollTop = 0;
      if (before) {
        if (inDetail) {
          if (panel.dataset.sheet === 'peek' || isMobile.matches) setSheet('half');
          detailEl.querySelector<HTMLElement>('.shrine-place__title')?.focus({ preventScroll: true });
        } else {
          // 回到清單時，把焦點與捲動位置還給剛才點的那一項
          const from = before.place
            ? (state.view === 'limited' ? limitedList : listEl).querySelector<HTMLElement>(`[data-place="${before.place}"]`)
            : routesEl.querySelector<HTMLElement>(`[data-route="${before.route}"]`);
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
  const leaveDetail = { place: null, route: null } as const;

  for (const btn of facetButtons) {
    btn.addEventListener('click', () => {
      const facet = btn.dataset.facet as FacetKey;
      const value = btn.dataset.value ?? 'all';
      messageEl.hidden = true;
      // 再點一次同一個 chip 就取消，不需要另外放「全部」
      update({ [facet]: state[facet] === value ? 'all' : value });
    });
  }

  searchEl.value = state.query;
  searchEl.addEventListener('input', () => {
    messageEl.hidden = true;
    update({ query: searchEl.value, view: 'places', ...leaveDetail });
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

  scrollEl.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as HTMLElement).closest<HTMLElement>('[data-place], [data-route]');
    if (!link) return;
    event.preventDefault();
    if (link.dataset.place) openPlace(link.dataset.place);
    else if (link.dataset.route) update({ route: link.dataset.route, place: null }, true);
  });

  // 滑過或用鍵盤走到清單項目時，地圖上同一間會亮起來
  const highlight = (event: Event): void => {
    const link = (event.target as HTMLElement).closest<HTMLElement>('[data-place]');
    mapView?.hover(link?.dataset.place ?? null);
  };
  scrollEl.addEventListener('pointerover', highlight);
  scrollEl.addEventListener('focusin', highlight);
  scrollEl.addEventListener('pointerleave', () => mapView?.hover(null));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && (state.place || state.route)) goBack();
  });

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

  const say = (text: string): void => {
    messageEl.textContent = text;
    messageEl.hidden = false;
  };
  nearEl.addEventListener('click', () => {
    if (!('geolocation' in navigator)) {
      say('這個瀏覽器不支援定位，請改用城市或車站搜尋。');
      return;
    }
    nearEl.disabled = true;
    nearEl.textContent = '定位中…';
    const done = (): void => {
      nearEl.disabled = false;
      nearEl.textContent = '離我最近';
    };
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        done();
        const at = { lat: coords.latitude, lng: coords.longitude };
        const [closest] = nearest(places, at);
        if (closest.km > NEARBY_LIMIT_KM) {
          say(`最近的是${closest.point.nameZh}，離你約 ${formatKm(closest.km)}。到當地再用，現在先選城市。`);
          return;
        }
        messageEl.hidden = true;
        userAt = at;
        update({ ...EMPTY_FILTERS, city: closest.point.city });
        searchEl.value = '';
        mapView?.showUser(at);
      },
      (error) => {
        done();
        say(
          error.code === error.PERMISSION_DENIED
            ? '沒有定位權限。可以在瀏覽器設定開啟，或直接搜尋車站名稱。'
            : '暫時抓不到位置，請稍後再試，或直接搜尋車站名稱。',
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  });

  // ── 手機抽屜：拖曳或點把手切換三段高度 ─────────────────
  type Sheet = 'peek' | 'half' | 'full';
  function setSheet(next: Sheet): void {
    panel.dataset.sheet = next;
    handleEl.setAttribute('aria-expanded', String(next !== 'peek'));
  }
  const sheetEl = handleEl.parentElement as HTMLElement;
  let drag: { startY: number; startHeight: number; moved: boolean } | null = null;
  handleEl.addEventListener('pointerdown', (event) => {
    if (!isMobile.matches) return;
    drag = { startY: event.clientY, startHeight: sheetEl.offsetHeight, moved: false };
    handleEl.setPointerCapture(event.pointerId);
  });
  handleEl.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dy = drag.startY - event.clientY;
    if (Math.abs(dy) > 6) drag.moved = true;
    if (!drag.moved) return;
    sheetEl.style.transition = 'none';
    sheetEl.style.height = `${Math.max(72, drag.startHeight + dy)}px`;
  });
  let suppressClick = false;
  const endDrag = (): void => {
    if (drag?.moved) {
      suppressClick = true;
      const ratio = sheetEl.offsetHeight / panel.offsetHeight;
      setSheet(ratio < 0.28 ? 'peek' : ratio < 0.6 ? 'half' : 'full');
    }
    sheetEl.style.removeProperty('transition');
    sheetEl.style.removeProperty('height');
    drag = null;
  };
  handleEl.addEventListener('pointerup', endDrag);
  handleEl.addEventListener('pointercancel', () => {
    endDrag();
    suppressClick = false;
  });
  handleEl.addEventListener('click', () => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    const next: Record<string, Sheet> = { peek: 'half', half: 'full', full: 'peek' };
    setSheet(next[panel.dataset.sheet ?? 'half'] ?? 'half');
  });

  // ── 地圖 ────────────────────────────────────────────────
  interface MapView {
    sync: (before: MapState | null) => void;
    hover: (slug: string | null) => void;
    showUser: (at: LatLng | null) => void;
  }

  const mapFailed = (): void => {
    noteEl.textContent = '地圖底圖載入失敗。清單與介紹仍可使用，重新整理可再試一次。';
    noteEl.hidden = false;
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
      if (!isMobile.matches) return { top: 90, right: 90, bottom: 60, left: 480 };
      // 抽屜高度有轉場，直接用目標比例算，不量動畫中的值
      const share = panel.dataset.sheet === 'peek' ? 0.14 : 0.46;
      // 下緣多留一段給授權標示，否則它會蓋住最南邊的圖釘
      return { top: 180, right: 45, bottom: panel.offsetHeight * share + 58, left: 45 };
    };
    const boundsOf = (points: LatLng[]): [[number, number], [number, number]] => {
      const lats = points.map((p) => p.lat);
      const lngs = points.map((p) => p.lng);
      return [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ];
    };

    const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    const map: MapLibreMap = new maplibre.Map({
      container: 'shrine-map',
      style: STYLE_URL[theme],
      bounds: boundsOf(places),
      fitBoundsOptions: { padding: padding(), maxZoom: 13 },
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    // OSM／OpenFreeMap 授權標示（ODbL 要求）
    map.addControl(new maplibre.AttributionControl({ compact: true }), 'bottom-right');
    map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'bottom-right');

    let styleReady = false;
    map.on('error', () => {
      // 單張圖磚失敗不影響使用；只有整份底圖樣式載不到才提示
      if (!styleReady) mapFailed();
    });

    // ── 城市徽章（拉遠時）
    const badges = known.cities.map((city) => {
      const inCity = places.filter((p) => p.city === city);
      const el = h('button', { type: 'button', class: 'shrine-badge', tabindex: '-1' });
      el.addEventListener('click', () => {
        // 限定分頁沒有城市篩選，點徽章只把鏡頭移過去
        if (state.view === 'limited') fit(mapPlaces().filter((p) => p.city === city));
        else update({ city });
      });
      // 京都與大阪在低縮放時很近，一個往上一個往下錯開
      const anchor = city === 'kyoto' ? 'bottom' : city === 'osaka' ? 'top' : 'center';
      new maplibre.Marker({ element: el, anchor })
        .setLngLat([
          inCity.reduce((sum, p) => sum + p.lng, 0) / inCity.length,
          inCity.reduce((sum, p) => sum + p.lat, 0) / inCity.length,
        ])
        .addTo(map);
      return { city, label: inCity[0].cityLabel, el };
    });

    // ── 圖釘。清單已提供等價的鍵盤操作，圖釘不再佔 60 個 Tab 停留點
    const pins = places.map((point) => {
      const pin = h('span', { class: `shrine-glyph is-${point.kind}` });
      const label = h('span', { class: 'shrine-pin__label' }, point.nameZh);
      const el = h(
        'button',
        { type: 'button', class: 'shrine-pin', tabindex: '-1', 'aria-label': point.nameZh },
        pin,
        label,
      );
      el.addEventListener('click', () => openPlace(point.slug));
      new maplibre.Marker({ element: el, anchor: 'center' }).setLngLat([point.lng, point.lat]).addTo(map);
      return { point, el, pin, label, width: 0 };
    });

    /** 標籤避讓：重要的先放，右邊放不下試左邊，都不行就只留圖釘。 */
    const layoutLabels = (): void => {
      const far = map.getZoom() < CITY_BADGE_ZOOM && !state.place && !state.route;
      panel.classList.toggle('is-far', far);
      if (far) return;
      const small = map.getZoom() < SMALL_PIN_ZOOM && !state.place && !state.route;
      panel.classList.toggle('is-small', small);
      const r = small ? 8 : 13;
      type Box = [number, number, number, number];
      const boxes = new Map<string, Box>();
      const active = pins.filter((p) => !p.el.classList.contains('is-hidden'));
      for (const p of active) {
        const { x, y } = map.project([p.point.lng, p.point.lat]);
        boxes.set(p.point.slug, [x - r, y - r, x + r, y + r]);
        p.width ||= p.label.offsetWidth;
      }
      const taken: { slug: string; box: Box }[] = [...boxes].map(([slug, box]) => ({ slug, box }));
      const stops = activeRoute()?.stops ?? [];
      const rank = (slug: string): number =>
        slug === state.place ? 0 : stops.includes(slug) ? 1 : recommended.includes(slug) ? 2 : 3;
      for (const p of [...active].sort((a, b) => rank(a.point.slug) - rank(b.point.slug))) {
        const { slug } = p.point;
        const [x0, y0] = boxes.get(slug) as Box;
        const [x, y] = [x0 + r, y0 + r];
        const right: Box = [x + 15, y - 10, x + 17 + p.width, y + 10];
        const left: Box = [x - 17 - p.width, y - 10, x - 15, y + 10];
        const spot = [right, left].find((b) =>
          taken.every((t) => t.slug === slug || b[0] > t.box[2] || b[2] < t.box[0] || b[1] > t.box[3] || b[3] < t.box[1]),
        );
        p.el.classList.toggle('has-label', Boolean(spot) || slug === state.place);
        p.el.classList.toggle('is-left', spot === left);
        if (spot) taken.push({ slug: `${slug}:label`, box: spot });
      }
    };
    map.on('moveend', layoutLabels);
    // 縮放途中只切換徽章／圖釘，標籤等停下來再排
    map.on('zoom', () => {
      if (panel.classList.contains('is-far') !== map.getZoom() < CITY_BADGE_ZOOM) layoutLabels();
    });

    // ── 路線虛線
    const drawRoute = (): void => {
      if (!styleReady) return;
      const route = activeRoute();
      const data: Parameters<GeoJSONSource['setData']>[0] = {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: route ? stopsOf(route).map((p) => [p.lng, p.lat]) : [],
        },
      };
      const source = map.getSource<GeoJSONSource>('shrine-route');
      if (source) {
        source.setData(data);
        return;
      }
      map.addSource('shrine-route', { type: 'geojson', data });
      map.addLayer({
        id: 'shrine-route',
        type: 'line',
        source: 'shrine-route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': theme === 'light' ? '#a94f3c' : '#e8a58f',
          'line-width': 3,
          'line-dasharray': [1, 2],
        },
      });
    };
    map.on('style.load', () => {
      styleReady = true;
      noteEl.hidden = true;
      drawRoute();
    });

    // ── 鏡頭。不設 essential，系統開「減少動態」時會直接跳到定位
    const fit = (points: LatLng[], maxZoom = 13.5): void => {
      if (points.length) map.fitBounds(boundsOf(points), { padding: padding(), maxZoom, duration: 900 });
    };
    let searchTimer: ReturnType<typeof setTimeout> | undefined;
    const moveCamera = (before: MapState | null): void => {
      clearTimeout(searchTimer);
      const place = state.place ? bySlug.get(state.place) : undefined;
      const route = activeRoute();
      if (place) {
        if (before?.place === state.place) return;
        // 用 fitBounds 而非 flyTo+offset：後者在「減少動態」下會忽略 offset，地點被面板蓋住
        fit([place], Math.max(map.getZoom(), 14));
        return;
      }
      if (route) {
        fit(stopsOf(route));
        return;
      }
      // 從介紹返回清單時保留目前視野，不把人甩回全景
      if (before?.place) return;
      const same =
        before &&
        before.route === state.route &&
        before.view === state.view &&
        before.city === state.city &&
        before.kind === state.kind &&
        before.theme === state.theme &&
        before.query === state.query;
      if (same) return;
      const typing = before !== null && before.query !== state.query;
      searchTimer = setTimeout(() => fit(mapPlaces()), typing ? 350 : 0);
    };

    const sync = (before: MapState | null): void => {
      const stops = activeRoute()?.stops ?? null;
      const onMap = mapPlaces();
      for (const { point, el, pin } of pins) {
        const stop = stops ? stops.indexOf(point.slug) : -1;
        const shown = stops ? stop >= 0 || point.slug === state.place : onMap.includes(point);
        // 從「附近順遊」跳到不符篩選的地點時，選中的那一間仍要看得到
        el.classList.toggle('is-hidden', !shown && point.slug !== state.place);
        el.classList.toggle('is-selected', point.slug === state.place);
        pin.classList.toggle('is-stop', stop >= 0);
        pin.textContent = stop >= 0 ? String(stop + 1) : '';
      }
      for (const { city, label, el } of badges) {
        const count = onMap.filter((p) => p.city === city).length;
        el.textContent = `${label} ${count}`;
        el.classList.toggle('is-hidden', count === 0);
      }
      drawRoute();
      layoutLabels();
      moveCamera(before);
    };

    const userEl = h('div', { class: 'shrine-user', role: 'img', 'aria-label': '你的位置' });
    const userMarker = new maplibre.Marker({ element: userEl });

    mapView = {
      sync,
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
