const CACHE_NAME = "nihongo-dojo-v18";

const APP_SHELL_FILES = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./icons/icon.svg",
  "./manifest.webmanifest",
  "./js/data-kana.js",
  "./js/data-kanji.js",
  "./js/data-courses.js",
  "./js/data-challenges.js",
  "./js/data-courses-extra.js",
  "./js/data-textbook.js",
  "./js/data-mock-n5.js",
  "./js/storage.js",
  "./js/audio.js",
  "./js/cloud-sync.js",
  "./js/ai-generator.js",
  "./js/app.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(function (cache) {
        return cache.addAll(APP_SHELL_FILES);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys.map(function (key) {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
            return Promise.resolve();
          })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-First for remote-pack.json so cloud question updates appear immediately when online
  if (url.pathname.endsWith("remote-pack.json")) {
    event.respondWith(
      fetch(req)
        .then(function (networkRes) {
          if (networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return networkRes;
        })
        .catch(function () {
          return caches.match(req);
        })
    );
    return;
  }

  // Network-First for HTML navigation so PWA updates (e.g. meta referrer / new scripts) apply immediately when online
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html")) {
    event.respondWith(
      fetch(req)
        .then(function (networkRes) {
          if (networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return networkRes;
        })
        .catch(function () {
          return caches.match(req).then(function (c) {
            return c || caches.match("./index.html");
          });
        })
    );
    return;
  }

  // Stale-While-Revalidate for app shell assets
  event.respondWith(
    caches.match(req).then(function (cached) {
      const networkFetch = fetch(req)
        .then(function (networkRes) {
          if (networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return networkRes;
        })
        .catch(function () {
          return cached;
        });
      return cached || networkFetch;
    })
  );
});
