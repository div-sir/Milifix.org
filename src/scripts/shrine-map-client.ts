// 與 trip-report 相同作法：maplibre-gl 從 public/vendor 載入（不進 bundle、
// 不吃 performance budget），CSS 動態 import，樣式用 OpenFreeMap（免 key）。
const maplibreModuleUrl = '/vendor/maplibre-gl/maplibre-gl.mjs';
const maplibreWorkerUrl = '/vendor/maplibre-gl/maplibre-gl-worker.mjs';

const STYLE_URL: Record<'dark' | 'light', string> = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  light: 'https://tiles.openfreemap.org/styles/positron',
};

interface ShrinePoint {
  slug: string;
  nameZh: string;
  nameJa: string;
  city: string;
  cityLabel: string;
  kindLabel: string;
  area: string;
  whyGo: string;
  nearestStation: string;
  walkMinutes: number;
  threadsUrl: string | null;
  kind: string;
  themes: string[];
  search: string;
  lat: number;
  lng: number;
}

const CITY_CENTERS: Record<string, { center: [number, number]; zoom: number }> = {
  all: { center: [137.2, 35.15], zoom: 6 },
  tokyo: { center: [139.76, 35.69], zoom: 11 },
  kyoto: { center: [135.74, 35.01], zoom: 11 },
  osaka: { center: [135.5, 34.68], zoom: 11 },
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

/** 用 Meta tokenless oEmbed 把熱門貼文直接嵌進地點卡；失敗保留連結。 */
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
  const dataEl = document.getElementById('shrine-map-data');
  const mapEl = document.getElementById('shrine-map');
  if (!dataEl || !mapEl) return;

  let points: ShrinePoint[] = [];
  try {
    points = JSON.parse(dataEl.textContent || '[]') as ShrinePoint[];
  } catch {
    return;
  }

  const countEl = document.getElementById('shrine-count');
  const searchEl = document.getElementById('shrine-search') as HTMLInputElement | null;

  let activeCity = 'all';
  let activeTheme = 'all';
  let activeKind = 'all';
  let query = '';

  // marker 元素由地圖建立後填入；篩選在地圖載入前也能先運作（只篩卡片）。
  const markerBySlug = new Map<string, HTMLElement>();
  let flyToCity: ((city: string) => void) | null = null;
  let selectPlace: ((point: ShrinePoint) => void) | null = null;

  const applyFilters = (): void => {
    let visible = 0;
    for (const point of points) {
      const cityOk = activeCity === 'all' || point.city === activeCity;
      const themeOk = activeTheme === 'all' || point.themes.includes(activeTheme);
      const kindOk = activeKind === 'all' || point.kind === activeKind;
      const searchOk = !query || point.search.includes(query);
      const show = cityOk && themeOk && kindOk && searchOk;
      if (show) visible += 1;
      const marker = markerBySlug.get(point.slug);
      if (marker) marker.classList.toggle('is-hidden', !show);
    }
    if (countEl) countEl.textContent = `${visible} 間`;
  };

  const wireChips = (selector: string, onPick: (value: string) => void): void => {
    const chips = [...document.querySelectorAll<HTMLButtonElement>(selector)];
    for (const chip of chips) {
      chip.addEventListener('click', () => {
        for (const c of chips) {
          c.classList.toggle('is-active', c === chip);
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        }
        onPick(chip.dataset.value || 'all');
      });
    }
  };

  wireChips('[data-city-chip]', (value) => {
    activeCity = value;
    applyFilters();
    flyToCity?.(value);
  });
  wireChips('[data-kind-chip]', (value) => {
    activeKind = value;
    applyFilters();
  });
  wireChips('[data-theme-chip]', (value) => {
    activeTheme = value;
    applyFilters();
  });
  const suggestEl = document.getElementById('shrine-suggest');
  const renderSuggest = (): void => {
    if (!suggestEl || !searchEl) return;
    const q = searchEl.value.trim().toLowerCase();
    suggestEl.replaceChildren();
    if (!q) {
      suggestEl.hidden = true;
      return;
    }
    const matches = points
      .filter((pt) => `${pt.nameZh} ${pt.nameJa} ${pt.area} ${pt.cityLabel}`.toLowerCase().includes(q))
      .slice(0, 8);
    if (matches.length === 0) {
      suggestEl.hidden = true;
      return;
    }
    for (const pt of matches) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shrine-suggest__item';
      const name = document.createElement('span');
      name.textContent = pt.nameZh;
      const meta = document.createElement('span');
      meta.className = 'shrine-suggest__meta';
      meta.textContent = `${pt.cityLabel}・${pt.kindLabel}｜${pt.area}`;
      btn.append(name, meta);
      btn.addEventListener('click', () => {
        suggestEl.hidden = true;
        searchEl.value = pt.nameZh;
        query = pt.nameZh.toLowerCase();
        applyFilters();
        selectPlace?.(pt);
      });
      li.appendChild(btn);
      suggestEl.appendChild(li);
    }
    suggestEl.hidden = false;
  };
  searchEl?.addEventListener('input', () => {
    query = searchEl.value.trim().toLowerCase();
    applyFilters();
    renderSuggest();
  });
  searchEl?.addEventListener('focus', renderSuggest);
  document.addEventListener('click', (event) => {
    if (suggestEl && !suggestEl.contains(event.target as Node) && event.target !== searchEl) {
      suggestEl.hidden = true;
    }
  });

  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-recommend]')) {
    btn.addEventListener('click', () => {
      const point = points.find((pt) => pt.slug === btn.dataset.recommend);
      if (point) selectPlace?.(point);
    });
  }

  applyFilters();

  // 地圖在接近視口時才載入，不拖慢首屏（同 trip-report 作法）。
  let started = false;
  const observer = new IntersectionObserver(
    (entries) => {
      if (started || !entries.some((e) => e.isIntersecting)) return;
      started = true;
      observer.disconnect();
      void loadMap();
    },
    { rootMargin: '100% 0px' },
  );
  observer.observe(mapEl);

  async function loadMap(): Promise<void> {
    const [maplibre] = await Promise.all([
      import(/* @vite-ignore */ maplibreModuleUrl) as Promise<typeof import('maplibre-gl')>,
      import('maplibre-gl/dist/maplibre-gl.css'),
    ]);
    maplibre.setWorkerUrl(maplibreWorkerUrl);

    const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    const map = new maplibre.Map({
      container: mapEl as HTMLElement,
      style: STYLE_URL[theme],
      center: CITY_CENTERS[activeCity].center,
      zoom: CITY_CENTERS[activeCity].zoom,
      attributionControl: false,
      cooperativeGestures: false,
    });
    map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'bottom-right');
    map.addControl(new maplibre.FullscreenControl(), 'top-right');
    map.addControl(
      new maplibre.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: false }),
      'bottom-right',
    );
    // OSM／OpenFreeMap 授權標示（ODbL 要求），compact 小 ⓘ 呈現。
    map.addControl(new maplibre.AttributionControl({ compact: true }), 'bottom-left');

    const noteEl = document.getElementById('shrine-map-note');
    map.on('error', () => noteEl?.classList.add('is-visible'));

    const placeCard = document.getElementById('shrine-place-card');
    const showPlaceCard = (point: ShrinePoint): void => {
      if (!placeCard) return;
      placeCard.replaceChildren();
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'shrine-place-card__close';
      close.textContent = '×';
      close.setAttribute('aria-label', '關閉介紹');
      close.addEventListener('click', () => {
        placeCard.hidden = true;
        for (const m of markerBySlug.values()) m.classList.remove('is-selected');
      });
      const meta = document.createElement('p');
      meta.className = 'shrine-place-card__meta';
      meta.textContent = `${point.cityLabel}・${point.kindLabel}｜${point.area}`;
      const title = document.createElement('h2');
      title.className = 'shrine-place-card__title';
      title.textContent = point.nameZh;
      const ja = document.createElement('p');
      ja.className = 'shrine-place-card__ja';
      ja.textContent = point.nameJa;
      const why = document.createElement('p');
      why.className = 'shrine-place-card__why';
      why.textContent = point.whyGo;
      const access = document.createElement('p');
      access.className = 'shrine-place-card__access';
      access.textContent = `${point.nearestStation} 步行約 ${point.walkMinutes} 分鐘`;
      const actions = document.createElement('div');
      actions.className = 'shrine-place-card__actions';
      const detail = document.createElement('a');
      detail.href = `/zh/shrine-map/${point.slug}/`;
      detail.textContent = '看完整介紹';
      const directions = document.createElement('a');
      directions.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${point.nameJa} ${point.cityLabel}`)}`;
      directions.target = '_blank';
      directions.rel = 'noopener noreferrer';
      directions.textContent = 'Google 地圖導航';
      actions.append(detail, directions);
      placeCard.append(close, meta, title, ja, why, access, actions);
      if (point.threadsUrl) {
        const postsTitle = document.createElement('p');
        postsTitle.className = 'shrine-place-card__posts-title';
        postsTitle.textContent = '熱門貼文';
        const posts = document.createElement('div');
        posts.className = 'shrine-place-card__embed';
        const loading = document.createElement('a');
        loading.href = point.threadsUrl;
        loading.target = '_blank';
        loading.rel = 'noopener noreferrer';
        loading.textContent = '在 Threads 開啟熱門貼文';
        posts.appendChild(loading);
        placeCard.append(postsTitle, posts);
        void embedThreadsPost(point.threadsUrl, posts);
      }
      placeCard.hidden = false;
    };

    for (const point of points) {
      const el = document.createElement('div');
      const marker = document.createElement('button');
      marker.type = 'button';
      marker.className = 'shrine-marker';
      marker.setAttribute('aria-label', `${point.nameZh}（查看介紹）`);
      const dot = document.createElement('span');
      dot.className = 'shrine-marker__dot';
      const label = document.createElement('span');
      label.className = 'shrine-marker__label';
      label.textContent = point.nameZh;
      marker.append(dot, label);
      marker.addEventListener('click', () => selectPlace?.(point));
      el.appendChild(marker);
      markerBySlug.set(point.slug, marker);
      new maplibre.Marker({ element: el, anchor: 'left' })
        .setLngLat([point.lng, point.lat])
        .addTo(map);
    }

    selectPlace = (point: ShrinePoint): void => {
      for (const m of markerBySlug.values()) m.classList.remove('is-selected');
      markerBySlug.get(point.slug)?.classList.add('is-selected');
      map.flyTo({ center: [point.lng, point.lat], zoom: Math.max(map.getZoom(), 13), essential: true });
      showPlaceCard(point);
    };

    flyToCity = (city: string): void => {
      const target = CITY_CENTERS[city] ?? CITY_CENTERS.all;
      map.flyTo({ center: target.center, zoom: target.zoom, essential: true });
    };

    // 地圖載入前使用者可能已經篩選過，同步一次 marker 顯示狀態。
    applyFilters();
  }
}
