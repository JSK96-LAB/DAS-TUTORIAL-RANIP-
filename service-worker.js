const CACHE_NAME = "das-tutorial-ranip-cache-v1";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./icon-192.png",
  "./icon-512.png"
];

// ১. Install: প্রয়োজনীয় স্ট্যাটিক ফাইল ক্যাশ করা এবং নতুন SW দ্রুত সক্রিয় করা
self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return Promise.allSettled(
        CORE_ASSETS.map(asset =>
          cache.add(asset).catch(() => null)
        )
      );
    })
  );
});

// ২. Activate: পুরনো ভার্সনের ক্যাশ মুছে ফেলা ও বর্তমান ক্লায়েন্ট নিয়ন্ত্রণ নেওয়া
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

// ৩. Fetch: API ও Drive/PDF রিকোয়েস্ট বাইপাস করে স্ট্যাটিক ফাইলে Network-First + Cache Fallback
self.addEventListener("fetch", event => {
  const request = event.request;
  const urlStr = request.url || "";

  // POST বা অন্য মেথড হলে সার্ভিস ওয়ার্কার হস্তক্ষেপ করবে না
  if (request.method !== "GET") {
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(urlStr);
  } catch (e) {
    return;
  }

  // Google Apps Script API, Google Drive ও বাইরের লিংক ক্যাশ করা হবে না
  if (
    parsedUrl.origin !== self.location.origin ||
    urlStr.includes("script.google.com") ||
    urlStr.includes("googleusercontent.com") ||
    urlStr.includes("drive.google.com")
  ) {
    return;
  }

  // HTML পেজ ও স্ট্যাটিক ফাইলের জন্য Network First, অফলাইনে থাকলে Cache Fallback
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.status === 200 && response.type === "basic") {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(request, responseClone).catch(() => {});
          });
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
