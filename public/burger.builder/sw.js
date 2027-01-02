/* global caches, self, fetch, URL, setTimeout */
const cachePrefix = "milifix-burger.builder-";
const cacheName = cachePrefix + "v10";
const root = "/burger.builder/";
const assets = [
  root,
  root + "builder.js?v=23",
  root + "group-room.js?v=4",
  root + "feedback.js",
  root + "appearance.js?v=1",
  root + "palette.css",
  root + "recipe.js?v=8",
  root + "order-store.js?v=5",
  root + "integrations.html",
  root + "integrations.js",
  root + "logo.svg?v=3",
  root + "logo-dark.svg?v=3",
  root + "i18n/index.js",
  root + "i18n/pending-order.js?v=2",
  root + "i18n/en.js",
  root + "i18n/zh.js",
  root + "i18n/ja.js",
  root + "manifest.webmanifest?v=3",
  root + "icon-192.png?v=3",
  root + "icon-512.png?v=3",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(assets))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function preferNetwork(event, key) {
  const cache = caches.open(cacheName);
  const download = fetch(event.request).then((response) => ({
    response,
    snapshot: response.ok ? response.clone() : null,
  }));
  event.waitUntil(
    Promise.all([cache, download])
      .then(([store, { snapshot }]) => {
        if (snapshot) return store.put(key, snapshot);
      })
      .catch(() => {}),
  );
  event.respondWith(
    (async () => {
      const cached = await (await cache).match(key);
      const online = download
        .then(({ response }) => (response.ok || !cached ? response : cached))
        .catch((error) => {
          if (cached) return cached;
          throw error;
        });
      if (!cached) return online;
      return Promise.race([online, new Promise((resolve) => setTimeout(resolve, 1800, cached))]);
    })(),
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(root)
  )
    return;
  const isPage =
    url.pathname === root ||
    url.pathname === root + "index.html" ||
    url.pathname === root + "integrations.html";
  if (request.mode === "navigate" && isPage) {
    const cacheKey = url.pathname === root + "integrations.html" ? url.pathname : root;
    preferNetwork(event, cacheKey);
    return;
  }
  if (
    url.pathname === root + "builder.js" ||
    url.pathname === root + "recipe.js" ||
    url.pathname === root + "order-store.js" ||
    url.pathname === root + "group-room.js" ||
    url.pathname === root + "feedback.js" ||
    url.pathname.startsWith(root + "i18n/")
  ) {
    preferNetwork(event, request);
    return;
  }
  if (assets.includes(url.pathname + url.search)) {
    event.respondWith(
      caches
        .open(cacheName)
        .then((cache) => cache.match(request))
        .then((cached) => cached || fetch(request)),
    );
  }
});
