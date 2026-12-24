import axios from 'axios';
import { clearCustomerToken, getCustomerToken } from '../utils/customerSession.js';
import { replaceBrandNameDeep } from '../utils/brandName.js';
import { isRequestRefused, siteClosedError } from '../domain/site/siteGate.js';

const serverUrl = 'https://backend-tijara-plus-stage.be-kite.com/api';
const envUrl = import.meta.env.VITE_API_BASE_URL;

const isBrowser = typeof window !== 'undefined';
const isDev = import.meta.env?.DEV;
const baseURL = envUrl || (isDev && isBrowser ? '/api' : serverUrl);

const api = axios.create({
  baseURL,
  timeout: 6000,
  headers: {
    'Accept': 'application/json',
  },
});

const apiMetrics = [];
const MAX_METRICS = 250;

const getStorage = () => (typeof localStorage !== 'undefined' ? localStorage : null);

const getRequestPath = (config = {}) => {
  const rawUrl = config.url || '';
  return rawUrl.split('?')[0].replace(/^\/api/, '') || '/';
};

const sanitizeParameters = (parameters = {}) => Object.fromEntries(
  Object.entries(parameters || {}).map(([key, value]) => {
    const sensitive = /token|password|secret|authorization|email|phone|address|card|cvv|iban/i.test(key);
    return [key, sensitive ? '[redacted]' : value];
  })
);

export const getRequestTimeout = (url = '') => {
  const path = String(url).split('?')[0].replace(/^\/api/, '');
  if (/^\/(frontend|v1\/website)\/(settings|categories|offers|sliders)(\/|$)/.test(path)) return 4000;
  if (/^\/(frontend|v1\/website)\/products\/[^/]+$/.test(path)) return 6000;
  if (/^\/(frontend|v1\/website)\/products(\/|$)/.test(path)) return 6000;
  return 6000;
};

const performanceMark = (name) => {
  try {
    if (typeof performance !== 'undefined' && typeof performance.mark === 'function') {
      performance.mark(name);
    }
  } catch (_) {
    // Performance marks must never affect a customer request.
  }
};

export const recordApiMetric = (metric) => {
  const entry = { ...metric, recorded_at: new Date().toISOString() };
  apiMetrics.push(entry);
  if (apiMetrics.length > MAX_METRICS) apiMetrics.shift();
  if (typeof window !== 'undefined') {
    window.__jabelApiMetrics = apiMetrics;
  }
  return entry;
};

export const getApiMetrics = () => [...apiMetrics];
export const clearApiMetrics = () => apiMetrics.splice(0, apiMetrics.length);

export const isCancelledRequest = (error) => Boolean(
  error?.code === 'ERR_CANCELED' ||
  error?.name === 'CanceledError' ||
  error?.name === 'AbortError' ||
  (typeof axios.isCancel === 'function' && axios.isCancel(error))
);

export const classifyApiError = (error) => {
  if (isCancelledRequest(error)) return 'cancelled';
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') return 'timeout';
  if (!error?.response) return 'network';
  if (error.response.status >= 500) return '5xx';
  if (error.response.status >= 400) return '4xx';
  return 'unknown';
};

/**
 * Attach only the token that belongs to the requested API surface.
 */
api.interceptors.request.use(config => {
  const storage = getStorage();
  const lang = storage?.getItem('lang') || 'ar';
  // A request may ask for a specific language (e.g. a product's labels in both languages).
  config.headers['Accept-Language'] = config.headers['Accept-Language'] || lang;

  const requestId = config.headers['X-Request-ID'] || `mg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  config.headers['X-Request-ID'] = requestId;
  config.timeout = config.timeout ?? getRequestTimeout(config.url);
  const cleanPath = getRequestPath(config);
  // The site is closed: no request leaves, from any page or script of the site.
  if (isRequestRefused(cleanPath)) throw siteClosedError(config);
  config.__jabelRequest = {
    requestId,
    startedAt: performanceNow(),
    endpoint: cleanPath,
    retryCount: config.__retryCount || 0,
  };
  if (!globalThis.__jabelFirstApiRequest) {
    globalThis.__jabelFirstApiRequest = true;
    performanceMark('jabel:first-api-request');
  }
  performanceMark(`jabel:api:start:${requestId}`);

  const isAdminOnlyPath = cleanPath.startsWith('/dashboard') || cleanPath.startsWith('/admin') || cleanPath.startsWith('/v1/admin');
  const token = isAdminOnlyPath ? null : getCustomerToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const performanceNow = () => {
  try {
    return typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
  } catch (_) {
    return Date.now();
  }
};

const finalizeMetric = (config, overrides = {}) => {
  const request = config?.__jabelRequest || {};
  const start = request.startedAt || performanceNow();
  const duration = Math.max(0, performanceNow() - start);
  const requestId = request.requestId || config?.headers?.['X-Request-ID'];
  performanceMark(`jabel:api:end:${requestId || 'unknown'}`);
  return recordApiMetric({
    endpoint: request.endpoint || getRequestPath(config),
    parameters: sanitizeParameters(config?.params || {}),
    start_time: start,
    end_time: start + duration,
    duration,
    status: overrides.status ?? null,
    retry_count: request.retryCount || 0,
    cache: overrides.cache || 'miss',
    aborted: Boolean(overrides.aborted),
    error_type: overrides.errorType,
  });
};

api.interceptors.response.use(
  response => {
    finalizeMetric(response.config, { status: response.status });
    if (getRequestPath(response.config).startsWith('/v1/website/products')) {
      performanceMark('jabel:products-api-complete');
    }
    response.data = replaceBrandNameDeep(response.data);
    return response;
  },
  error => {
    finalizeMetric(error.config, {
      status: error.response?.status || null,
      aborted: isCancelledRequest(error),
      errorType: classifyApiError(error),
    });
    const isUnauthenticated = error.response?.status === 401
      || (error.response?.status === 500 && error.response?.data?.message === 'Unauthenticated.');
    if (isUnauthenticated) {
      const cleanPath = getRequestPath(error.config);
      // The customer endpoints (the ones that need a login). A 401 there means the token expired or was revoked,
      // so the session is dropped and the app is told (it then shows the visitor as logged out).
      const isAuthCheckPath = /^\/(v1\/(website|mobile)\/(orders|returns|reviews|profile|addresses|wishlists)|v1\/user|frontend\/(user|profile|orders|returns|addresses|wallet))(\/|$)/.test(cleanPath);
      if (isAuthCheckPath) {
        clearCustomerToken();
        getStorage()?.removeItem('c_user');
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem('c_user');
        }
        if (typeof window !== 'undefined') window.dispatchEvent(new Event('customer-session-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
