import api from '../config/axios';
import { getCached, parseCollectionResponse, parseDataResponse, peekFresh } from './apiClient';
import { normalizeSiteSlider } from './siteDataMappers';

const clean = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''));

// The API accepts only these message types (lowercase). The contact form's subjects are free text (Arabic or
// English), so each one is mapped to the closest type; anything unknown is a general inquiry.
const CONTACT_TYPES = ['support', 'inquiry', 'complaint', 'suggestion'];
const CONTACT_SUBJECT_TYPES = {
  'استفسار عن منتج': 'inquiry',
  'طلب صيانة وتركيب': 'support',
  'استفسار عن طلب أو شحنة': 'inquiry',
  'شكوى أو اقتراح': 'complaint',
  'أخرى': 'inquiry',
};
export const contactTypeOf = (value) => {
  const text = String(value || '').trim();
  const lower = text.toLowerCase();
  if (CONTACT_TYPES.includes(lower)) return lower;
  return CONTACT_SUBJECT_TYPES[text] || 'inquiry';
};

export const settingsService = {
  /** The site settings if a fresh copy is cached (logo, colours, texts), else null. Synchronous. */
  peekSettings() {
    const body = peekFresh('/v1/website/settings');
    return body === undefined ? null : parseDataResponse(body);
  },

  /** The site images if a fresh copy is cached, else null. Synchronous. */
  peekSiteImages() {
    const body = peekFresh('/v1/website/site-images');
    return body === undefined ? null : parseCollectionResponse(body).items;
  },

  async getSettings(options = {}) {
    const body = await getCached('/v1/website/settings', {}, {
      cache: options.cache,
      refresh: options.refresh,
      signal: options.signal,
      retries: options.retries ?? 2,
      timeout: options.timeout ?? 4000,
    });
    return parseDataResponse(body);
  },

  async getSliders(params = { is_active: 1 }, options = {}) {
    const body = await getCached('/v1/website/sliders', clean(params), {
      cache: options.cache,
      refresh: options.refresh,
      signal: options.signal,
      retries: options.retries ?? 2,
      timeout: options.timeout ?? 4000,
    });
    return parseCollectionResponse(body).items.map(normalizeSiteSlider);
  },

  async getSiteImages(options = {}) {
    const body = await getCached('/v1/website/site-images', {}, {
      cache: options.cache,
      refresh: options.refresh,
      signal: options.signal,
      retries: options.retries ?? 2,
      timeout: options.timeout ?? 4000,
    });
    return parseCollectionResponse(body).items;
  },

  async getCountries(options = {}) {
    const body = await getCached('/frontend/countries', {}, {
      cache: options.cache,
      refresh: options.refresh,
      signal: options.signal,
      retries: options.retries ?? 2,
    });
    return parseCollectionResponse(body).items;
  },

  async getCities(countryId = null, options = {}) {
    const params = countryId ? { country_id: countryId } : {};
    const body = await getCached('/frontend/cities', params, {
      cache: options.cache,
      refresh: options.refresh,
      signal: options.signal,
      retries: options.retries ?? 2,
    });
    return parseCollectionResponse(body).items;
  },

  async getShippingRates(options = {}) {
    const body = await getCached('/frontend/city-shipping-rates', {}, {
      cache: options.cache,
      refresh: options.refresh,
      signal: options.signal,
      retries: options.retries ?? 2,
    });
    return parseCollectionResponse(body).items;
  },

  async getTopics(params = { status: 'published' }, options = {}) {
    const body = await getCached('/frontend/topics', clean(params), {
      cache: options.cache,
      refresh: options.refresh,
      signal: options.signal,
      retries: options.retries ?? 2,
    });
    return parseCollectionResponse(body).items;
  },

  async getTopicBySlug(slug, options = {}) {
    const body = await getCached(`/frontend/topics/${encodeURIComponent(slug)}`, {}, {
      cache: options.cache,
      refresh: options.refresh,
      signal: options.signal,
      retries: options.retries ?? 2,
    });
    return parseDataResponse(body);
  },

  async sendContactMessage(messageData) {
    const response = await api.post('/v1/website/contacts', {
      name: messageData.name,
      email: messageData.email,
      phone: messageData.phone,
      type: contactTypeOf(messageData.type || messageData.subject),
      message: messageData.message,
    });
    return response.data;
  },
};

export default settingsService;
