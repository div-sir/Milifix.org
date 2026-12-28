/* global caches, self */
// 漢堡配置器搬到 /burger.builder/ 了。舊的 service worker 會一直從快取拿出舊頁，
// 也不能跟著轉址更新，所以這支留在原位：清掉舊快取、註銷自己，下次開就會轉到新網址。
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key.startsWith("milifix-burger-builder-")).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.registration.unregister()),
  );
});
