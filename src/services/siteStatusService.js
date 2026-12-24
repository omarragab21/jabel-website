import settingsService from './settingsService';
import { settingsToObject } from '../utils/siteSettings';
import { isFresh, siteAnswered, siteClosedError, siteGate, siteUnreachable } from '../domain/site/siteGate';

let running = null;

/** Asks the API (never the browser's saved copy, not even when the request fails: it may say «live» long after closing) and moves the door. Never throws. */
export const checkSiteStatus = () => {
  running ??= settingsService.getSettings({ refresh: true, staleOnError: false, retries: siteGate.state === 'open' ? 2 : 0 })
    .then((data) => {
      const settings = settingsToObject(data);
      // A shop with no settings saved yet is live, but an empty answer never opens a site that is closed.
      const empty = !Object.keys(settings).some((key) => key !== 'social_links');
      if (!empty || siteGate.state !== 'closed') siteAnswered(settings);
    })
    .catch(siteUnreachable)
    .finally(() => { running = null; });
  return running;
};

/** Before an order or a payment: the site must be known to be open right now, otherwise it is refused. */
export const requireOpenSite = async () => {
  if (isFresh()) return;
  await checkSiteStatus();
  if (!isFresh()) throw siteClosedError();
};
