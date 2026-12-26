import api from '../config/axios';
import { getCached, parseCollectionResponse, parseDataResponse, peekFresh } from './apiClient';
import { normalizeSiteSlider } from './siteDataMappers';
import { contactPayload } from '../domain/site/contactMessage';

const clean = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''));

const MAX_PAGES = 20;
/** Every item of a paginated list (the API pages by 15), each page cached like any other GET. */
const getAllPages = async (endpoint, params = {}, options = {}) => {
  const requestOptions = { cache: options.cache, refresh: options.refresh, signal: options.signal, retries: options.retries ?? 2, timeout: options.timeout ?? 6000 };
  const first = parseCollectionResponse(await getCached(endpoint, params, requestOptions));
  const lastPage = Math.min(Number(first.last_page) || 1, MAX_PAGES);
  if (lastPage <= 1) return first.items;
  const rest = await Promise.all(Array.from({ length: lastPage - 1 }, (_, index) => (
    getCached(endpoint, { ...params, page: index + 2 }, requestOptions)
  )));
  return [first.items, ...rest.map((body) => parseCollectionResponse(body).items)].flat();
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
      staleOnError: options.staleOnError,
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

  // Store locations (Postman: Website > Store Locations). Each list walks every page.
  async getCities(params = {}, options = {}) {
    return getAllPages('/v1/website/cities', clean(params), options);
  },

  async getAreas(cityId = null, options = {}) {
    return getAllPages('/v1/website/areas', cityId ? { city_id: cityId } : {}, options);
  },

  async getBranches(params = {}, options = {}) {
    return getAllPages('/v1/website/branches', clean(params), options);
  },

  /** Active news bar lines (Postman: Website > New Paper Lines). */
  async getNewsLines(options = {}) {
    return getAllPages('/v1/website/new-paper-lines', {}, options);
  },

  async sendContactMessage(messageData) {
    const response = await api.post('/v1/website/contacts', contactPayload(messageData));
    return response.data;
  },
};

export default settingsService;
