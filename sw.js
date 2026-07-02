/* ============================================================================
   sw.js — v10
   Fixes:
   - Network-first for ALL navigation requests (prevents cached-redirect loop)
   - Never cache opaque responses or redirects
   - GAS data: stale-while-revalidate with 60s TTL
   - Static assets: cache-first with background refresh
   - v10: precache list completed (was missing bulk-operations.js,
     app-polish.js, css/login.css, student-edit.html) — release audit fix
   ============================================================================ */
const CACHE_NAME = "pwa-v10";
const DATA_CACHE = "pwa-data-v2";
const DATA_TTL_MS = 60 * 1000;

const ASSETS = [
  "./index.html",
  "./login.html",
  "./student.html",
  "./student-view.html",
  "./student-edit.html",
  "./category.html",
  "./settings.html",
  "./manifest.json",
  "./css/app.css",
  "./css/login.css",
  "./js/Student.script.js",
  "./js/StudentHTML.script.js",
  "./js/Category.script.js",
  "./js/CategoryHTML.script.js",
  "./js/globals.shim.js",
  "./js/nav.js",
  "./js/backend.config.js",
  "./js/backends/gas.backend.js",
  "./js/backends/java.backend.js",
  "./js/theme.js",
  "./js/empty-state.js",
  "./js/export-csv.js",
  "./js/csv-utils.js",
  "./js/student-ux.js",
  "./js/student-actions.js",
  "./js/bulk-operations.js",
  "./js/app-polish.js",
  "./js/perf-cache.js",
  "./js/perf-skeleton.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((url) =>
          cache.add(url).catch((err) => console.warn("[sw] precache skip:", url, err))
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== DATA_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ── Safe cache put: never store opaque, error, or redirect responses ──────
function safeCachePut(cache, request, response) {
  if (
    !response ||
    response.status !== 200 ||
    response.type === "opaque" ||
    response.redirected       // never cache a redirect
  ) {
    return;
  }
  cache.put(request, response.clone()).catch(() => {});
}

// ── GAS data: stale-while-revalidate ───────────────────────────────────────
async function swrGas(request) {
  const cache  = await caches.open(DATA_CACHE);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request)
    .then((res) => {
      if (res && res.status === 200 && res.type !== "opaque") {
        const copy    = res.clone();
        const headers = new Headers(copy.headers);
        headers.set("x-perf-cached-at", String(Date.now()));
        copy.blob().then((b) =>
          cache.put(request, new Response(b, { status: 200, headers }))
        );
      }
      return res;
    })
    .catch(() => cached || new Response("Offline", { status: 503 }));

  if (cached) {
    const ts = parseInt(cached.headers.get("x-perf-cached-at") || "0", 10);
    if (Date.now() - ts < DATA_TTL_MS) return cached; // still fresh
    fetchPromise.catch(() => {});
    return cached; // stale but serve immediately; refresh in background
  }
  return fetchPromise;
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = event.request.url;
  if (!url.startsWith("http")) return;

  // GAS API calls: stale-while-revalidate
  if (url.includes("script.google.com")) {
    event.respondWith(swrGas(event.request));
    return;
  }

  // ── Navigation / HTML requests ──────────────────────────────────────────
  // Always network-first. The JS auth guard does location redirects; if the
  // SW served a stale HTML page that then tried to redirect, Cloudflare's
  // own redirect rules could create a loop. Network-first prevents that.
  const isNav = event.request.mode === "navigate";
  const isHTML = url.endsWith(".html") || url.endsWith("/") || isNav;

  if (isHTML) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Only cache clean 200s — never cache redirects
          if (response && response.status === 200 && !response.redirected) {
            caches.open(CACHE_NAME).then((c) => safeCachePut(c, event.request, response));
          }
          return response;
        })
        .catch(() =>
          caches.match(event.request).then(
            (cached) => cached || new Response("Offline", { status: 503 })
          )
        )
    );
    return;
  }

  // ── Static assets (JS / CSS / images): cache-first ─────────────────────
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200 || response.type === "opaque") {
            return response;
          }
          caches.open(CACHE_NAME).then((c) => safeCachePut(c, event.request, response));
          return response;
        })
        .catch(
          () => new Response("Service Unavailable", { status: 503 })
        );
    })
  );
});
