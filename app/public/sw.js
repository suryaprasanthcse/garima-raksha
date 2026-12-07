const cacheName = "garima-raksha-shell-v2";
const pages = ["/", "/hi/", "/guidance/", "/hi/guidance/"];
const assets = ["/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];
const isChunk = (path) => /^\/_next\/static\/[\w./~-]+\.(css|js|woff2)$/.test(path);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...pages, ...assets]);
    const chunks = new Set();
    for (const page of pages) {
      const response = await cache.match(page);
      const html = await response.text();
      for (const [, path] of html.matchAll(/\b(?:src|href)="(\/_next\/static\/[^"]+)"/g)) {
        if (isChunk(path)) chunks.add(path);
      }
    }
    await cache.addAll([...chunks]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith("garima-raksha-shell-") && key !== cacheName)
        .map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || url.search) return;
  const shell = event.request.mode === "navigate" && pages.includes(url.pathname);
  const asset = assets.includes(url.pathname) || isChunk(url.pathname);
  if (!shell && !asset) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    if (asset) return (await cache.match(url.pathname)) ?? fetch(event.request);
    try {
      return await fetch(event.request);
    } catch {
      return (await cache.match(url.pathname)) ?? Response.error();
    }
  })());
});
