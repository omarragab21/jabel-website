// Tells the server which browser to push to: POST /v1/website/device-tokens { token, platform: 'web' } when a
// signed-in customer has a push token, DELETE when notifications are turned off or the customer logs out.
// Best effort: a failure never blocks turning notifications on, the next refresh tries again.
import api from '../config/axios';
import { getCustomerToken } from '../utils/customerSession.js';

const SENT_KEY = 'push_token_sent';

const readSent = () => { try { return localStorage.getItem(SENT_KEY) || ''; } catch { return ''; } };
const writeSent = (value) => { try { if (value) localStorage.setItem(SENT_KEY, value); else localStorage.removeItem(SENT_KEY); } catch { /* storage unavailable */ } };

/** The key the server saw last: token + who it was sent for, so another account on this browser sends again. */
const keyOf = (token) => `${token}|${getCustomerToken() || ''}`;

export const registerDeviceToken = async (token) => {
  if (!token || !getCustomerToken()) return false;
  if (readSent() === keyOf(token)) return true;
  try {
    await api.post('/v1/website/device-tokens', {
      token,
      platform: 'web',
      device_name: (typeof navigator !== 'undefined' && navigator.userAgent ? navigator.userAgent : 'web').slice(0, 120),
    });
    writeSent(keyOf(token));
    return true;
  } catch {
    return false;
  }
};

export const unregisterDeviceToken = async (token) => {
  writeSent('');
  if (!token || !getCustomerToken()) return false;
  try {
    await api.delete('/v1/website/device-tokens', { data: { token, platform: 'web' } });
    return true;
  } catch {
    return false;
  }
};
