const CACHE_PREFIX = 'aie-public-';
// Increment when a release changes these public assets.
const CACHE_NAME = CACHE_PREFIX + '1';
const PUBLIC_ASSETS = new Set([
  "/",
  "/styles.css",
  "/favicon.svg",
  "/manifest.webmanifest",
  "/js/pwa.js",
  "/icons/academy-180.png",
  "/icons/academy-192.png",
  "/icons/academy-512.png",
  "/js/activities-capstone.js",
  "/js/activities-core.js",
  "/js/activities-eval.js",
  "/js/activities.js",
  "/js/activity-helpers.js",
  "/js/app.js",
  "/js/art.js",
  "/js/dom.js",
  "/js/learn.js",
  "/js/library.js",
  "/js/mission-labs.js",
  "/js/mission-meta.js",
  "/js/mission-rail.js",
  "/js/mission-review.js",
  "/js/mission.js",
  "/js/onboarding.js",
  "/js/portfolio.js",
  "/js/preboot.js",
  "/js/progress.js",
  "/js/sanitize.js",
  "/js/sync.js",
  "/curriculum/cards.json",
  "/curriculum/chapters/ch00.json",
  "/curriculum/chapters/ch01.json",
  "/curriculum/chapters/ch02.json",
  "/curriculum/chapters/ch03.json",
  "/curriculum/chapters/ch04.json",
  "/curriculum/chapters/ch05.json",
  "/curriculum/chapters/ch06.json",
  "/curriculum/chapters/ch07.json",
  "/curriculum/chapters/ch08.json",
  "/curriculum/chapters/ch09.json",
  "/curriculum/diagnostic.json",
  "/curriculum/glossary.json",
  "/curriculum/sources.json",
  "/curriculum/tutorial.json",
  "/labs/manifest.json",
  "/labs/ch00/simulate.py",
  "/labs/ch01/simulate.py",
  "/labs/ch02/simulate.py",
  "/labs/ch03/simulate.py",
  "/labs/ch04/simulate.py",
  "/labs/ch05/simulate.py",
  "/labs/ch06/simulate.py",
  "/labs/ch07/simulate.py",
  "/labs/ch08/simulate.py",
  "/labs/ch09/simulate.py"
]);

// Only public curriculum files and application assets can enter this cache.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll([...PUBLIC_ASSETS])));
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.search ||
      !PUBLIC_ASSETS.has(url.pathname)) return;
  event.respondWith((async () => {
    let network;
    try {
      network = await fetch(event.request);
      if (network.ok || network.status < 500) return network;
    } catch {
      // The Mac may be unreachable even while the device has Wi-Fi.
    }
    const cache = await caches.open(CACHE_NAME);
    return await cache.match(url.pathname) || network || Response.error();
  })());
});
