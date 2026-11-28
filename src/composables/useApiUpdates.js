// Pages render from the cached API data at once (no skeleton on a reload); the API client then fetches a
// fresh copy in the background and fires API_UPDATED_EVENT when it differs. This lets a page update itself
// quietly when that happens: `reload` runs once (debounced) for any update to one of the given endpoints.
import { onMounted, onUnmounted } from 'vue';
import { API_UPDATED_EVENT } from '../services/apiClient';

/** True when the updated endpoint is one the page shows (prefix match: '/v1/website/products' covers /products/5). */
export const endpointMatches = (endpoint, prefixes) => {
  const path = String(endpoint || '');
  return (Array.isArray(prefixes) ? prefixes : [prefixes]).some((prefix) => {
    const wanted = String(prefix || '');
    return Boolean(wanted) && (path === wanted || path.startsWith(wanted.endsWith('/') ? wanted : `${wanted}/`) || path.startsWith(`${wanted}?`));
  });
};

/**
 * Listens for background updates outside of a component (returns the stop function).
 * Several updates arriving together (a catalogue is several pages) trigger one reload.
 */
export const listenForApiUpdates = (prefixes, reload, { delay = 250, target = typeof window !== 'undefined' ? window : null } = {}) => {
  if (!target) return () => {};
  let timer = null;
  const onUpdate = (event) => {
    if (!endpointMatches(event?.detail?.endpoint, prefixes)) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      Promise.resolve().then(reload).catch(() => {});
    }, delay);
  };
  target.addEventListener(API_UPDATED_EVENT, onUpdate);
  return () => {
    clearTimeout(timer);
    target.removeEventListener(API_UPDATED_EVENT, onUpdate);
  };
};

/** In a component: listens while it is mounted. */
export function useApiUpdates(prefixes, reload, options) {
  let stop = () => {};
  onMounted(() => { stop = listenForApiUpdates(prefixes, reload, options); });
  onUnmounted(() => stop());
}
