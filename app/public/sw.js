const cacheName = "garima-raksha-shell-v1";
const pages = ["/", "/hi/"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(pages)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("garima-raksha-shell-") && key !== cacheName)
        .map((key) => caches.delete(key))),
    ),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method === "GET" &&
    event.request.mode === "navigate" &&
    url.origin === self.location.origin &&
    url.search === "" &&
    pages.includes(url.pathname)
  ) {
    event.respondWith(
      fetch(event.request).catch(async () =>
        (await caches.open(cacheName)).match(url.pathname).then((page) => page ?? Response.error()),
      ),
    );
  }
});
