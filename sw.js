// Offline support: cache the app files, serve from cache, refresh in the background.
// Bump VERSION whenever app files or data change so phones pick up the update.
const VERSION = "pp-guide-v4";
const FILES = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "icons.js",
  "fonts/nunito-latin.woff2",
  "data/fish.js",
  "data/bugs.js",
  "data/shore.js",
  "data/recipes.js",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.open(VERSION).then((cache) =>
      cache.match(event.request, { ignoreSearch: true }).then((hit) => {
        const network = fetch(event.request)
          .then((res) => { if (res.ok) cache.put(event.request, res.clone()); return res; })
          .catch(() => hit);
        return hit || network;
      })
    )
  );
});
