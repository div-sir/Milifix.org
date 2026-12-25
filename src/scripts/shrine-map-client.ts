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
  tokyo: { center: [139.76, 35.69], zoom: 11.4 },
  kyoto: { center: [135.74, 35.01], zoom: 11.5 },
  osaka: { center: [135.5, 34.68], zoom: 11.5 },
};

const CLUSTER_SWITCH_ZOOM = 10.2;
const SRC_CLUSTERS = 'shrines-cluster-src';
const LAYER_CLUSTER_CIRCLE = 'shrines-cluster-circle';
const LAYER_CLUSTER_COUNT = 'shrines-cluster-count';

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
      `https://graph.threads.com/v1.0/oembed?url=${encodeURIComponent(url)}&maxwidth=380`,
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

function currentTheme(): 'dark' | 'light' {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function toClusterGeoJson(list: ShrinePoint[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: list.map((pt) => ({
      type: 'Feature',
      properties: { slug: pt.slug, city: pt.city },
      geometry: { type: 'Point', coordinates: [pt.lng, pt.lat] },
    })),
  };
}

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
  const emptyStateEl = document.getElementById('shrine-empty-state');
  const clearFiltersBtn = document.getElementById('shrine-clear-filters');
  const recommendAside = document.getElementById('shrine-recommend');
  const recommendCards = [...document.querySelectorAll<HTMLButtonElement>('[data-recommend]')];
  const overlayEl = document.getElementById('shrine-map-overlay');
  const overlayToggle = document.getElementById('shrine-overlay-toggle') as HTMLButtonElement | null;
  const overlayToggleLabel = document.getElementById('shrine-overlay-toggle-label');
  const filterBadge = document.getElementById('shrine-active-filter-badge');

  let activeCity = 'all';
  let activeTheme = 'all';
  let activeKind = 'all';
  let query = '';
  let selectedSlug: string | null = null;

  // 手機寬度預設收合篩選面板，讓首屏優先展示地圖
  const syncOverlayToggleLabel = (): void => {
    const collapsed = overlayEl?.classList.contains('is-collapsed') ?? false;
    if (overlayToggle) overlayToggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    if (overlayToggleLabel) overlayToggleLabel.textContent = collapsed ? '篩選' : '收合';
  };
  if (window.matchMedia('(max-width: 900px)').matches) {
    overlayEl?.classList.add('is-collapsed');
  }
  syncOverlayToggleLabel();
  overlayToggle?.addEventListener('click', () => {
    overlayEl?.classList.toggle('is-collapsed');
    syncOverlayToggleLabel();
  });

  // marker 元素由地圖建立後填入；篩選在地圖載入前也能先運作（只篩卡片）。
  const markerBySlug = new Map<string, HTMLElement>();
  let flyToCity: ((city: string) => void) | null = null;
  let selectPlace: ((point: ShrinePoint) => void) | null = null;
  let syncMapClustersAndLabels: ((visiblePoints: ShrinePoint[]) => void) | null = null;
  let closePlaceCard: (() => void) | null = null;

  const matchesPoint = (point: ShrinePoint): boolean => {
    const cityOk = activeCity === 'all' || point.city === activeCity;
    const themeOk = activeTheme === 'all' || point.themes.includes(activeTheme);
    const kindOk = activeKind === 'all' || point.kind === activeKind;
    const searchOk = !query || point.search.includes(query);
    return cityOk && themeOk && kindOk && searchOk;
  };

  const updateFilterBadge = (): void => {
    let activeCount = 0;
    if (activeCity !== 'all') activeCount += 1;
    if (activeKind !== 'all') activeCount += 1;
    if (activeTheme !== 'all') activeCount += 1;
    if (query) activeCount += 1;
    if (filterBadge) {
      filterBadge.textContent = String(activeCount);
      filterBadge.hidden = activeCount === 0;
    }
  };

  const applyFilters = (): void => {
    const visiblePoints: ShrinePoint[] = [];
    for (const point of points) {
      const show = matchesPoint(point);
      if (show) visiblePoints.push(point);
      const marker = markerBySlug.get(point.slug);
      if (marker) marker.classList.toggle('is-filtered-out', !show);
    }

    // 同步篩選「推薦」卡片清單
    let visibleRecs = 0;
    for (const card of recommendCards) {
      const city = card.dataset.city ?? '';
      const kind = card.dataset.kind ?? 'shrine';
      const themes = (card.dataset.themes ?? '').split(',').filter(Boolean);
      const search = card.dataset.search ?? '';
      const show =
        (activeCity === 'all' || city === activeCity) &&
        (activeKind === 'all' || kind === activeKind) &&
        (activeTheme === 'all' || themes.includes(activeTheme)) &&
        (!query || search.includes(query));
      card.hidden = !show;
      if (show) visibleRecs += 1;
    }
    if (recommendAside) recommendAside.hidden = visibleRecs === 0;

    if (countEl) countEl.textContent = `${visiblePoints.length} 間`;
    if (emptyStateEl) emptyStateEl.hidden = visiblePoints.length > 0;
    updateFilterBadge();
    syncMapClustersAndLabels?.(visiblePoints);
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

  const resetChipGroup = (selector: string): void => {
    const chips = [...document.querySelectorAll<HTMLButtonElement>(selector)];
    for (const c of chips) {
      const on = c.dataset.value === 'all';
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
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

  clearFiltersBtn?.addEventListener('click', () => {
    activeCity = 'all';
    activeKind = 'all';
    activeTheme = 'all';
    query = '';
    if (searchEl) searchEl.value = '';
    resetChipGroup('[data-city-chip]');
    resetChipGroup('[data-kind-chip]');
    resetChipGroup('[data-theme-chip]');
    applyFilters();
    flyToCity?.('all');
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
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (suggestEl && !suggestEl.hidden) {
      suggestEl.hidden = true;
      return;
    }
    closePlaceCard?.();
  });

  for (const btn of recommendCards) {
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

    let theme = currentTheme();
    const initialSlug = new URLSearchParams(window.location.search).get('spot');
    const initialPoint = initialSlug ? points.find((p) => p.slug === initialSlug) : undefined;

    const map = new maplibre.Map({
      container: mapEl as HTMLElement,
      style: STYLE_URL[theme],
      center: initialPoint ? [initialPoint.lng, initialPoint.lat] : CITY_CENTERS[activeCity].center,
      zoom: initialPoint ? 13.5 : CITY_CENTERS[activeCity].zoom,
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
    closePlaceCard = (): void => {
      if (!placeCard) return;
      placeCard.hidden = true;
      selectedSlug = null;
      for (const m of markerBySlug.values()) m.classList.remove('is-selected');
      const url = new URL(window.location.href);
      url.searchParams.delete('spot');
      window.history.replaceState({}, '', url.toString());
    };

    const showPlaceCard = (point: ShrinePoint): void => {
      if (!placeCard) return;
      placeCard.replaceChildren();

      // 固定頂部列：避免往下滑動看 Threads 嵌入時，關閉鈕被捲出畫面
      const head = document.createElement('div');
      head.className = 'shrine-place-card__head';
      const meta = document.createElement('p');
      meta.className = 'shrine-place-card__meta';
      meta.textContent = `${point.cityLabel}・${point.kindLabel}｜${point.area}`;
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'shrine-place-card__close';
      close.textContent = '×';
      close.setAttribute('aria-label', '關閉介紹');
      close.addEventListener('click', () => closePlaceCard?.());
      head.append(meta, close);

      const body = document.createElement('div');
      body.className = 'shrine-place-card__body';

      const title = document.createElement('h2');
      title.className = 'shrine-place-card__title';
      title.textContent = point.nameZh;
      body.appendChild(title);

      // 日文名與中文名完全相同時（如「明治神宮」），不重複顯示副標
      if (point.nameJa && point.nameJa.trim() !== point.nameZh.trim()) {
        const ja = document.createElement('p');
        ja.className = 'shrine-place-card__ja';
        ja.textContent = point.nameJa;
        body.appendChild(ja);
      }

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

      body.append(why, access, actions);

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
        body.append(postsTitle, posts);
        void embedThreadsPost(point.threadsUrl, posts);
      }

      placeCard.append(head, body);
      placeCard.hidden = false;
    };

    // ── GeoJSON 叢集圖層（遠景縮小時將 60 間收合成城市／區域計數氣泡）──
    const mountClusterLayers = (visiblePoints: ShrinePoint[]): void => {
      if (!map.getSource(SRC_CLUSTERS)) {
        map.addSource(SRC_CLUSTERS, {
          type: 'geojson',
          data: toClusterGeoJson(visiblePoints),
          cluster: true,
          clusterMaxZoom: 10,
          clusterRadius: 52,
        });
      }
      if (!map.getLayer(LAYER_CLUSTER_CIRCLE)) {
        map.addLayer({
          id: LAYER_CLUSTER_CIRCLE,
          type: 'circle',
          source: SRC_CLUSTERS,
          paint: {
            'circle-color': theme === 'light' ? '#b85c48' : '#c96f5a',
            'circle-radius': ['step', ['get', 'point_count'], 18, 8, 22, 18, 28],
            'circle-stroke-width': 3,
            'circle-stroke-color': theme === 'light' ? '#faf5ec' : '#2b2320',
            'circle-opacity': 0.94,
          },
        });
      }
      if (!map.getLayer(LAYER_CLUSTER_COUNT)) {
        map.addLayer({
          id: LAYER_CLUSTER_COUNT,
          type: 'symbol',
          source: SRC_CLUSTERS,
          layout: {
            'text-field': ['to-string', ['get', 'point_count']],
            'text-size': 13,
          },
          paint: {
            'text-color': '#fffdf7',
          },
        });
      }
    };

    map.on('click', LAYER_CLUSTER_CIRCLE, (ev) => {
      const feature = ev.features?.[0];
      if (!feature || feature.geometry.type !== 'Point') return;
      const coords = feature.geometry.coordinates as [number, number];
      const clusterId = feature.properties?.cluster_id as number | undefined;
      const src = map.getSource(SRC_CLUSTERS) as
        | { getClusterExpansionZoom?: (id: number) => Promise<number> }
        | undefined;
      if (clusterId !== undefined && typeof src?.getClusterExpansionZoom === 'function') {
        void src
          .getClusterExpansionZoom(clusterId)
          .then((zoom) => {
            map.flyTo({
              center: coords,
              zoom: Math.max(zoom, CLUSTER_SWITCH_ZOOM + 0.8),
              essential: true,
            });
          })
          .catch(() => {
            map.flyTo({ center: coords, zoom: 11.4, essential: true });
          });
      } else {
        map.flyTo({ center: coords, zoom: 11.4, essential: true });
      }
    });
    map.on('mouseenter', LAYER_CLUSTER_CIRCLE, () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', LAYER_CLUSTER_CIRCLE, () => {
      map.getCanvas().style.cursor = '';
    });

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

    // 智慧標籤避讓：縮放時保留所有可點圓點，只隱藏互相重疊的名稱膠囊
    const updateZoomDisplayAndCollisions = (): void => {
      const zoom = map.getZoom();
      const useClusters = zoom < CLUSTER_SWITCH_ZOOM;

      if (map.getLayer(LAYER_CLUSTER_CIRCLE)) {
        map.setLayoutProperty(LAYER_CLUSTER_CIRCLE, 'visibility', useClusters ? 'visible' : 'none');
      }
      if (map.getLayer(LAYER_CLUSTER_COUNT)) {
        map.setLayoutProperty(LAYER_CLUSTER_COUNT, 'visibility', useClusters ? 'visible' : 'none');
      }

      for (const marker of markerBySlug.values()) {
        const filteredOut = marker.classList.contains('is-filtered-out');
        marker.classList.toggle('is-hidden', filteredOut || useClusters);
      }
      if (useClusters) return;

      // 先顯示所有可見 marker 的標籤再做螢幕空間重疊檢查（選取中的優先保留）
      const candidates: Array<{ slug: string; label: HTMLElement; rect: DOMRect }> = [];
      for (const [slug, marker] of markerBySlug.entries()) {
        const label = marker.querySelector<HTMLElement>('.shrine-marker__label');
        if (!label) continue;
        if (marker.classList.contains('is-hidden')) {
          label.classList.remove('is-collided');
          continue;
        }
        label.classList.remove('is-collided');
        candidates.push({ slug, label, rect: label.getBoundingClientRect() });
      }
      // 選中項目排最前，確保標籤永遠不被別人擠掉
      candidates.sort((a, b) => (a.slug === selectedSlug ? -1 : b.slug === selectedSlug ? 1 : 0));

      const placed: DOMRect[] = [];
      const pad = 4;
      for (const item of candidates) {
        const r = item.rect;
        const collides = placed.some(
          (p) =>
            !(
              r.right + pad < p.left ||
              r.left - pad > p.right ||
              r.bottom + pad < p.top ||
              r.top - pad > p.bottom
            ),
        );
        if (collides) {
          item.label.classList.add('is-collided');
        } else {
          placed.push(r);
        }
      }
    };

    syncMapClustersAndLabels = (visiblePoints: ShrinePoint[]): void => {
      const src = map.getSource(SRC_CLUSTERS) as { setData?: (d: GeoJSON.FeatureCollection) => void } | undefined;
      src?.setData?.(toClusterGeoJson(visiblePoints));
      updateZoomDisplayAndCollisions();
    };

    map.on('load', () => {
      const visiblePoints = points.filter(matchesPoint);
      mountClusterLayers(visiblePoints);
      updateZoomDisplayAndCollisions();
    });
    map.on('zoomend', updateZoomDisplayAndCollisions);
    map.on('moveend', updateZoomDisplayAndCollisions);

    selectPlace = (point: ShrinePoint): void => {
      selectedSlug = point.slug;
      for (const m of markerBySlug.values()) m.classList.remove('is-selected');
      markerBySlug.get(point.slug)?.classList.add('is-selected');
      if (window.matchMedia('(max-width: 900px)').matches) {
        overlayEl?.classList.add('is-collapsed');
        syncOverlayToggleLabel();
      }
      map.flyTo({ center: [point.lng, point.lat], zoom: Math.max(map.getZoom(), 13.4), essential: true });
      showPlaceCard(point);
      const url = new URL(window.location.href);
      url.searchParams.set('spot', point.slug);
      window.history.replaceState({}, '', url.toString());
    };

    flyToCity = (city: string): void => {
      const target = CITY_CENTERS[city] ?? CITY_CENTERS.all;
      map.flyTo({ center: target.center, zoom: target.zoom, essential: true });
    };

    // 切換深淺主題時同步更新底圖樣式與叢集圈層
    const themeObserver = new MutationObserver(() => {
      const next = currentTheme();
      if (next === theme) return;
      theme = next;
      map.setStyle(STYLE_URL[theme]);
      map.once('styledata', () => {
        const visiblePoints = points.filter(matchesPoint);
        mountClusterLayers(visiblePoints);
        updateZoomDisplayAndCollisions();
      });
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    // 若網址帶有 ?spot=<slug>，載入後自動展開該神社介紹
    if (initialPoint) {
      selectPlace(initialPoint);
    } else {
      applyFilters();
    }
  }
}
