/* Lets the site install as an app and open without a connection.
   It always tries the network first, so edits show up straight away. */
const CACHE = "vicann-3";
const SHELL = [
  "index.html", "menu.html", "offers.html", "story.html", "visit.html", "checkout.html",
  "css/style.css", "fonts/geist-latin-wght-normal.woff2", "images/logo.webp",
  "js/theme.js", "js/config.js", "js/menu-data.js", "js/content.js", "js/saved-content.js", "js/core.js", "js/layout.js", "js/shop.js",
  "js/home.js", "js/menu.js", "js/offers.js", "js/story.js", "js/visit.js", "js/checkout.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith("vicann-") && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  /* Accounts are never kept on the device. The photos the owner added are. */
  if (request.method !== "GET" || url.origin !== location.origin || (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/images/"))) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) event.waitUntil(cache.put(request, response.clone()));
      return response;
    } catch (error) {
      const saved = await cache.match(request, { ignoreSearch: true })
        || (request.mode === "navigate" && await cache.match("index.html"));
      if (saved) return saved;
      throw error;
    }
  })());
});
