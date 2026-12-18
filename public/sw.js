/* Jabel static-asset cache. API requests are never intercepted. */
const VERSION = 'v3';
const STATIC_CACHE = `jb-static-${VERSION}`;
const IMAGE_CACHE = `jb-images-${VERSION}`;
// When each cached image was stored (one tiny entry per image), so an old copy is refreshed in the background.
const IMAGE_META_CACHE = `jb-images-meta-${VERSION}`;
const PAGE_CACHE = `jb-pages-${VERSION}`;
const KNOWN_CACHES = [STATIC_CACHE, IMAGE_CACHE, IMAGE_META_CACHE, PAGE_CACHE];

// Images: every picture of the site, whatever server it comes from (products, categories, banners, logos,
// CSS backgrounds…). A cached picture is shown at once with no network request; once it is older than
// IMAGE_MAX_AGE_MS it is still shown, and a fresh copy is fetched in the background for the next visit.
const MAX_IMAGES = 400;
const IMAGE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const NAVIGATION_TIMEOUT_MS = 4000;
// Vite emits content-hashed files (name-AbC123xy.js), which can never change.
const HASHED_ASSET = /^\/assets\/.+-[A-Za-z0-9_-]{8,}\.(?:js|css|woff2?|ttf|png|jpe?g|webp|avif|svg|gif)$/;
const EXTERNAL_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'backend-tijara-plus-stage.be-kite.com'];

// QA V4 2026-12-18 (item 26): with no connection, reloading a page showed the browser's own error screen, because
// the page and its scripts were only cached on a later visit. The worker now stores the app shell and the files it
// loads as soon as it installs, so the store opens offline and shows its own "no connection" state.
const precacheShell = async () => {
  const response = await fetch('/', { cache: 'no-cache' });
  if (!response.ok || !(response.headers.get('content-type') || '').includes('text/html')) return;
  const html = await response.clone().text();
  await (await caches.open(PAGE_CACHE)).put('/index.html', response);
  const assets = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]))]
    .filter((path) => HASHED_ASSET.test(path));
  const statics = await caches.open(STATIC_CACHE);
  await Promise.all(assets.map((path) => statics.add(path).catch(() => {})));
};

// Last resort when there is no network and no cached shell yet: a small page of our own instead of the browser's.
const offlinePage = () => new Response(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>لا يوجد اتصال</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:'IBM Plex Sans Arabic',Tahoma,sans-serif;background:#f8fafc;color:#0f172a;text-align:center}main{padding:32px;max-width:420px}h1{font-size:20px;margin:0 0 8px}p{margin:0 0 20px;color:#64748b;line-height:1.6}button{border:0;border-radius:8px;padding:12px 24px;background:#267B00;color:#fff;font:700 14px inherit;cursor:pointer}</style></head>
<body><main><h1>لا يوجد اتصال بالإنترنت</h1><p>تأكد من اتصالك بالإنترنت ثم أعد المحاولة.<br><span dir="ltr">No internet connection. Check your connection and try again.</span></p><button onclick="location.reload()">إعادة المحاولة · Retry</button></main></body></html>`, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });

// The page that was open while the worker installed loaded its scripts before the worker could see them; it sends
// their addresses so the same page also opens offline.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'cache-assets' || !Array.isArray(event.data.urls)) return;
  const paths = event.data.urls
    .map((raw) => { try { return new URL(raw, self.location.origin); } catch { return null; } })
    .filter((url) => url && url.origin === self.location.origin && HASHED_ASSET.test(url.pathname))
    .map((url) => url.pathname)
    .slice(0, 200);
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => Promise.all(paths.map(async (path) => {
    if (!(await cache.match(path))) await cache.add(path).catch(() => {});
  }))));
});

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precacheShell().catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => !KNOWN_CACHES.includes(name)).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

const trim = async (cacheName, max) => {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
};

const cacheable = (response) => response && (response.ok || response.type === 'opaque');

const isImageRequest = (request, url) => request.destination === 'image'
  || /^\/(?:public\/)?storage\//.test(url.pathname)
  || /\.(?:png|jpe?g|webp|avif|gif|svg|ico|bmp)$/i.test(url.pathname);

const storedAt = async (key) => {
  const meta = await caches.open(IMAGE_META_CACHE);
  const entry = await meta.match(key);
  if (!entry) return 0;
  const time = Number(await entry.text());
  return Number.isFinite(time) ? time : 0;
};

// The oldest pictures go first once there are more than MAX_IMAGES (cache keys keep the order they were added).
const trimImages = async (max = MAX_IMAGES) => {
  const [images, meta] = await Promise.all([caches.open(IMAGE_CACHE), caches.open(IMAGE_META_CACHE)]);
  const keys = await images.keys();
  const extra = keys.slice(0, Math.max(0, keys.length - max));
  await Promise.all(extra.flatMap((key) => [images.delete(key), meta.delete(key.url)]));
};

const storeImage = async (request, response) => {
  if (!cacheable(response)) return;
  const [images, meta] = await Promise.all([caches.open(IMAGE_CACHE), caches.open(IMAGE_META_CACHE)]);
  try {
    // put() replaces an existing copy and appends it (Cache API spec), so a refreshed picture moves to the
    // newest end and the ones in use are the last to be trimmed.
    await images.put(request, response);
    await meta.put(request.url, new Response(String(Date.now())));
    await trimImages();
  } catch {
    // Storage full: drop the older half and carry on; the picture itself was already shown.
    await trimImages(Math.floor(MAX_IMAGES / 2)).catch(() => {});
  }
};

const keepAlive = (event, promise) => {
  const quiet = promise.catch(() => {});
  try { event.waitUntil(quiet); } catch { /* the event already ended; the promise still runs */ }
  return quiet;
};

const fetchAndStoreImage = async (event) => {
  const response = await fetch(event.request);
  if (cacheable(response)) keepAlive(event, storeImage(event.request, response.clone()));
  return response;
};

const cachedImage = async (event) => {
  const { request } = event;
  let hit;
  try {
    hit = await (await caches.open(IMAGE_CACHE)).match(request);
  } catch {
    hit = undefined;
  }
  if (!hit) return fetchAndStoreImage(event);
  const age = Date.now() - await storedAt(request.url).catch(() => 0);
  if (age > IMAGE_MAX_AGE_MS) keepAlive(event, fetchAndStoreImage(event));
  return hit;
};

const cacheFirst = async (request, cacheName) => {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (cacheable(response)) cache.put(request, response.clone());
  return response;
};

const staleWhileRevalidate = async (event, cacheName, max) => {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(event.request);
  const refresh = fetch(event.request).then((response) => {
    if (cacheable(response)) {
      cache.put(event.request, response.clone()).then(() => (max ? trim(cacheName, max) : null));
    }
    return response;
  });
  if (hit) {
    event.waitUntil(refresh.catch(() => {}));
    return hit;
  }
  return refresh;
};

// HTML is always fetched fresh so a new deployment is picked up on the next
// visit; the cached shell is only a fallback for flaky or offline networks.
const networkFirstPage = async (event) => {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await Promise.race([
      fetch(event.request),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NAVIGATION_TIMEOUT_MS)),
    ]);
    if (response.ok && (response.headers.get('content-type') || '').includes('text/html')) {
      cache.put('/index.html', response.clone());
    }
    return response;
  } catch {
    const shell = await cache.match('/index.html');
    if (shell) return shell;
    try {
      return await fetch(event.request);
    } catch {
      return offlinePage();
    }
  }
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;

  // Every picture, from this site or any other server (an image opened as a page, and the build's hashed
  // files, which already have their own cache, are left out).
  if (request.mode !== 'navigate' && !(sameOrigin && HASHED_ASSET.test(url.pathname)) && isImageRequest(request, url)) {
    event.respondWith(cachedImage(event));
    return;
  }

  if (!sameOrigin) {
    if (!EXTERNAL_HOSTS.includes(url.hostname)) return;
    // Only static-looking external requests; the backend's JSON API is left alone.
    if (url.hostname === 'backend-tijara-plus-stage.be-kite.com') return;
    event.respondWith(staleWhileRevalidate(event, STATIC_CACHE));
    return;
  }

  if (request.mode === 'navigate') {
    // Real files (sitemap.xml, feeds, verification files) are not the SPA shell.
    if (/\.[a-z0-9]+$/i.test(url.pathname)) return;
    event.respondWith(networkFirstPage(event));
    return;
  }
  if (HASHED_ASSET.test(url.pathname) || url.pathname.startsWith('/fonts/')) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }
  if (['script', 'style', 'font'].includes(request.destination)) {
    event.respondWith(staleWhileRevalidate(event, STATIC_CACHE));
  }
});
