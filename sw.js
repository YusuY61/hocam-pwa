// Hocam PWA — service worker. Tüm varlıkları önbelleğe alır → çevrimdışı çalışır.
// Veri IndexedDB'de (SW'nin işi yok); burada yalnızca uygulama kabuğu cache'lenir.
const CACHE = "hocam-v2";

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/theme.css",
  "./css/components.css",
  "./css/screens.css",
  "./js/main.js",
  "./js/app.js",
  "./js/ui.js",
  "./js/components.js",
  "./js/format.js",
  "./js/models.js",
  "./js/store.js",
  "./js/import.js",
  "./js/seed.js",
  "./js/notify.js",
  "./js/backup.js",
  "./js/screens/home.js",
  "./js/screens/student-detail.js",
  "./js/screens/swipe.js",
  "./js/screens/pickers.js",
  "./js/screens/lessons-tab.js",
  "./js/screens/lesson-form.js",
  "./js/screens/payments-tab.js",
  "./js/screens/take-payment.js",
  "./js/screens/info-tab.js",
  "./js/screens/student-form.js",
  "./js/screens/settings.js",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Cache-first; ağ varsa arka planda tazele (stale-while-revalidate).
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  e.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
