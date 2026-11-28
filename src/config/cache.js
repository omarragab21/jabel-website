// Cache policy for public storefront data (settings, logo, colours, sliders,
// categories, offers, products, cities, pages).
//
// Every public response is kept (in memory and in localStorage, up to a week).
// Inside PUBLIC_CACHE_TTL_MS a page renders straight from the cache with no
// request. Once it is older the page still renders the cached copy at once (no
// loading state) and a fresh copy is fetched in the background; when it
// differs, the page updates itself (API_UPDATED_EVENT). Skeletons only show on
// the very first visit, before anything was ever cached.
//
// Customer data (cart checks, orders, profile, wallet) is never cached.
const DEFAULT_CACHE_SECONDS = 60;
const MIN_CACHE_SECONDS = 5;
const MAX_CACHE_SECONDS = 10 * 60;

const readSeconds = () => {
  const raw = Number(import.meta.env?.VITE_CACHE_SECONDS ?? import.meta.env?.VITE_HOME_REFRESH_SECONDS);
  const seconds = Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_CACHE_SECONDS;
  return Math.min(MAX_CACHE_SECONDS, Math.max(MIN_CACHE_SECONDS, seconds));
};

export const CACHE_SECONDS = readSeconds();
export const PUBLIC_CACHE_TTL_MS = CACHE_SECONDS * 1000;

// While the home page is open it fetches a fresh copy once per cache window,
// so it never shows data older than the window either.
export const HOME_REFRESH_INTERVAL_MS = PUBLIC_CACHE_TTL_MS;
