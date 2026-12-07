

const CACHE_NAME = "das-tutorial-ranip-v4";

const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .catch(error => console.log("Cache error:", error))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = req.url || "";

  if (req.method !== "GET") return;

  // Never cache Google Apps Script data
  if (
    url.includes("script.google.com") ||
    url.includes("googleusercontent.com")
  ) return;

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200 && res.type === "basic") {
          const clone = res.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(req, clone))
            .catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});

