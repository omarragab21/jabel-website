import { PUSH_SW_SCOPE } from '../firebase/pushConstants.js';

// The service worker caches static files (hashed JS/CSS, fonts, images) so
// repeat visits do not re-download them. API data is cached separately in
// services/apiClient.js and is never touched by the worker.
export const registerServiceWorker = () => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  if (!import.meta.env.PROD) {
    // A worker left over from a production build would serve stale files to the dev server.
    // The push worker (its own scope, see firebase/webPush.js) caches nothing, so it stays.
    navigator.serviceWorker.getRegistrations()
      .then((registrations) => registrations
        .filter((registration) => !registration.scope.includes(PUSH_SW_SCOPE))
        .forEach((registration) => registration.unregister()))
      .catch(() => {});
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
    // Hand the worker the scripts and styles this page already loaded, so it opens offline too (QA V4 item 26).
    navigator.serviceWorker.ready.then((registration) => {
      const urls = performance.getEntriesByType('resource').map((entry) => entry.name).filter((name) => name.includes('/assets/'));
      registration.active?.postMessage({ type: 'cache-assets', urls });
    }).catch(() => {});
  });
};
