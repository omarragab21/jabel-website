/**
 * Auth Store - Customer Authentication
 * 
 * Simple, clean, reactive state for customer sessions.
 * Token is stored under 'c_token' to avoid conflicts with admin token.
 */
import { reactive, computed } from 'vue';
import api from '../config/axios';
import { cartState } from './cart';
import { clearCustomerToken, getCustomerToken, setCustomerToken } from '../utils/customerSession.js';

const CUSTOMER_USER_KEY = 'c_user';

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(CUSTOMER_USER_KEY) || sessionStorage.getItem(CUSTOMER_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const getResponseUser = (payload) => payload?.user || payload?.customer || payload?.admin || payload?.data || null;

// ─── State ────────────────────────────────────────────────────────────────────
export const authState = reactive({
  token: getCustomerToken(),
  user: null,
  loading: false,
});

// ─── Computed ─────────────────────────────────────────────────────────────────
export const isLoggedIn = computed(() => !!authState.token);
export const currentUser = computed(() => authState.user);

// ─── Actions ──────────────────────────────────────────────────────────────────
export const authActions = {
  /**
   * Run on app mount to restore user from existing token
   */
  async init() {
    if (!authState.token) return;
    // The Jabel auth contract returns the user with the login response and does
    // not expose a profile endpoint in the auth collection. Restore only the
    // session user; authentication itself always happens through the API.
    authState.user = getStoredUser();
    cartState.syncWithToken();
  },

  /**
   * Login with email & password
   */
  async login(credentials, options = {}) {
    authState.loading = true;
    try {
      const res = await api.post('/v1/auth/login', credentials);
      this._setSession(res.data.token, getResponseUser(res.data), options.remember ?? true);
      return res.data;
    } finally {
      authState.loading = false;
    }
  },

  /**
   * Login with Google / Apple: POST /v1/auth/social-login with { id_token, provider, provider_id, email, name }
   * (see utils/socialLoginPayload.js); the server answers like a normal login (token + user).
   */
  async socialLogin(payload, options = {}) {
    authState.loading = true;
    try {
      const res = await api.post('/v1/auth/social-login', payload);
      this._setSession(res.data.token, getResponseUser(res.data), options.remember ?? true);
      return res.data;
    } finally {
      authState.loading = false;
    }
  },

  /**
   * Register a new customer
   */
  async register(data) {
    authState.loading = true;
    try {
      const form = new FormData();
      form.append('name', data.name || '');
      form.append('email', data.email || '');
      form.append('password', data.password || '');
      form.append('password_confirmation', data.password_confirmation ?? data.password ?? '');
      form.append('phone_number', data.phone_number || data.phone || '');
      if (data.image_file) form.append('image_file', data.image_file);
      const res = await api.post('/v1/auth/register', form);
      this._setSession(res.data.token, getResponseUser(res.data));
      return res.data;
    } finally {
      authState.loading = false;
    }
  },

  /**
   * Logout the current customer
   */
  async logout() {
    try {
      await api.post('/v1/auth/logout');
    } catch (_) {
      // Even if the server call fails, clear locally
    }
    this._clearSession();
    window.location.href = '/';
  },

  /**
   * Delete the signed-in customer's account: DELETE /v1/website/account with the password as confirmation
   * (QA V4 2026-12-18, item 12; the old DELETE /profile answers 405). On success the session is cleared here.
   */
  async deleteAccount(password) {
    await api.delete('/v1/website/account', { data: { password } });
    this._clearSession();
  },

  // ─── Private Helpers ────────────────────────────────────────────────────────
  _setSession(token, user, remember = true) {
    authState.token = token;
    const safeUser = user && typeof user === 'object'
      ? (({ password, remember_token, token: _t, access_token: _a, ...rest }) => rest)(user)
      : null;
    authState.user = safeUser;
    setCustomerToken(token, remember);
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(CUSTOMER_USER_KEY, JSON.stringify(safeUser || {}));
    // Preserve any guest cart/wishlist by moving it to the new token key
    cartState.migrateToToken(token);
    cartState.syncWithToken();
  },

  _clearSession() {
    // Clear the authenticated user's data before removing the token, otherwise
    // cartState would resolve the guest storage keys and leave user data behind.
    cartState.clear();
    authState.token = null;
    authState.user = null;
    clearCustomerToken();
    localStorage.removeItem(CUSTOMER_USER_KEY);
    sessionStorage.removeItem(CUSTOMER_USER_KEY);
  },
};

// The API answered 401 on a customer endpoint (token expired or revoked): the axios layer already removed the stored
// session, so the in-memory state follows and the visitor is shown as logged out.
if (typeof window !== 'undefined') {
  window.addEventListener('customer-session-expired', () => {
    if (!authState.token) return;
    authState.token = null;
    authState.user = null;
    cartState.syncWithToken();
  });
}
