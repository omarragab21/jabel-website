import { shallowReactive } from 'vue';
import { isSiteBlocked } from './siteStatus.js';

// The door of the website. Nothing of the site (pages, layout, data, orders) is available until the shop's status is
// known to be live, and everything closes the moment it is not. App.vue draws the door, config/axios.js refuses the
// requests, services/siteStatusService.js asks the API.
//
// There is no splash screen: the page opens at once when the server that sent it had just seen the site live (the
// «site-live» mark api/seo-index.js writes; a closed site is never sent at all) or when this browser saw it live last
// time. The API is asked in any case and closes the page if that changed.
//
//   checking  neither is known: an empty page for the moment the first answer takes
//   open      the site is live
//   closed    under construction / updating: only the notice page is shown
//   unknown   the API cannot be reached and this browser never saw the site open: a retry page, not the site

const MEMORY_KEY = 'jabel_site_status';
const KEEP = ['site_status', 'site_status_message_ar', 'site_status_message_en', 'site_name', 'site_name_ar', 'site_name_en', 'primary_color', 'secondary_color'];
/** How long an answer is trusted when an order is about to be placed. */
export const FRESH_FOR = 45_000;

const storage = () => {
  try { return globalThis.localStorage ?? null; } catch { return null; }
};
const readMemory = () => {
  try {
    const saved = JSON.parse(storage()?.getItem(MEMORY_KEY) || 'null');
    return saved && typeof saved === 'object' ? saved : null;
  } catch {
    return null;
  }
};
const remember = (settings) => {
  try { storage()?.setItem(MEMORY_KEY, JSON.stringify(Object.fromEntries(KEEP.filter((key) => settings?.[key]).map((key) => [key, settings[key]])))); } catch { /* storage blocked */ }
};

/** When the server saw the site live (0: it did not say). */
const servedLiveAt = () => Number(globalThis.document?.querySelector?.('meta[name="site-live"]')?.content) || 0;
const MARK_LASTS = 120_000;

/**
 * The door as the page opens. A site that was closed last time only opens on a mark written just now: the page may be
 * the copy the service worker keeps for when there is no connection, with an old mark in it.
 */
export const openingState = (memory, liveAt = 0, now = Date.now()) => {
  if (isSiteBlocked(memory)) return Math.abs(now - liveAt) < MARK_LASTS ? 'open' : 'closed';
  return memory || liveAt ? 'open' : 'checking';
};

const memory = readMemory();
export const siteGate = shallowReactive({ state: openingState(memory, servedLiveAt()), settings: memory || {}, checkedAt: 0 });

/** A real answer of the settings API. */
export const siteAnswered = (settings, now = Date.now()) => {
  siteGate.settings = settings || {};
  siteGate.state = isSiteBlocked(settings) ? 'closed' : 'open';
  siteGate.checkedAt = now;
  remember(settings);
};

/** The API could not be reached. A closed site stays closed; a visitor who already had the site open keeps it. */
export const siteUnreachable = () => {
  if (siteGate.state !== 'checking' && siteGate.state !== 'unknown') return;
  siteGate.state = readMemory() ? 'open' : 'unknown';
};

export const isFresh = (now = Date.now()) => siteGate.state === 'open' && siteGate.checkedAt > 0 && now - siteGate.checkedAt < FRESH_FOR;

/** The error a refused request ends with: shaped like a server answer, so every form shows its message as usual. */
export const siteClosedError = (config) => {
  const english = storage()?.getItem('lang') === 'en';
  const closed = siteGate.state === 'closed';
  const message = closed
    ? (english ? 'The website is closed at the moment. Please try again later.' : 'الموقع مغلق حالياً. يرجى المحاولة لاحقاً.')
    : (english ? 'We could not confirm the store is open. Check your connection and try again.' : 'تعذّر التأكد من أن المتجر مفتوح. تحقق من اتصالك وحاول مرة أخرى.');
  return Object.assign(new Error(message), { code: 'SITE_CLOSED', config, response: { status: 503, data: { message }, headers: {}, config } });
};

/** While closed, only the settings (which say when the site is back) may be asked for. */
export const isRequestRefused = (path) => siteGate.state === 'closed' && !/^\/(v1\/website|frontend)\/settings$/.test(path);
