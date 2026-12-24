import { currentLang } from '../../../utils/localeText.js';
import api from '../../../config/axios';
import returnsService from '../../../services/returnsService';
import settingsService from '../../../services/settingsService';
import { listSiteOrders } from '../../invoice/services/siteOrdersApi';
import { authState } from '../../../store/auth';

const unwrap = (response) => response?.data?.data ?? response?.data ?? response;

const unwrapList = (response) => {
  const body = response?.data ?? response;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.data?.data)) return body.data.data;
  if (Array.isArray(body?.items)) return body.items;
  return [];
};

const firstValue = (...values) => values.find((value) => value !== undefined && value !== null && value !== '');

const normalizeAddress = (address = {}) => ({
  ...address,
  name: firstValue(address.name, address.full_name, address.recipient_name, ''),
  full_name: firstValue(address.full_name, address.name, address.recipient_name, ''),
  phone: firstValue(address.phone, address.phone_number, ''),
  phone_number: firstValue(address.phone_number, address.phone, ''),
  region: firstValue(address.region, address.area, ''),
  area: firstValue(address.area, address.region, ''),
});

const toAddressPayload = (address = {}) => {
  const payload = {
    name: firstValue(address.name, address.full_name, address.recipient_name),
    phone_number: firstValue(address.phone_number, address.phone),
    city: typeof address.city === 'object' ? firstValue(address.city.name, address.city.name_ar, address.city.name_en) : address.city,
    area: firstValue(address.area, address.region),
    address: address.address,
    notes: address.notes,
    is_default: Boolean(address.is_default),
  };
  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined && value !== null));
};

const toProfilePayload = (profile = {}) => {
  const payload = {
    name: firstValue(profile.name, profile.full_name),
    phone_number: firstValue(profile.phone_number, profile.phone),
  };
  if (firstValue(profile.email)) payload.email = profile.email;
  // The key the API stores is `birth_date`, as "YYYY-MM-DD" (the mobile app sends the same).
  const birthDay = /^(\d{4}-\d{2}-\d{2})/.exec(String(firstValue(profile.birth_date, profile.birthDate) || ''));
  if (birthDay) payload.birth_date = birthDay[1];
  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined && value !== null));
};

export const profileService = {
  async getUser() {
    const response = await api.get('/v1/website/profile');
    return unwrap(response);
  },

  async getAddresses() {
    const response = await api.get('/v1/website/addresses');
    return unwrapList(response).map(normalizeAddress);
  },

  async getOrders() {
    return listSiteOrders();
  },

  // There is no notifications endpoint: the history is built from the orders (see
  // domain/notifications/customerNotifications.js) plus the public Firestore feed.
  async getPublicFeed() {
    const { fetchNotifications } = await import('../../../firebase/notificationsStore.js');
    return fetchNotifications({ lang: currentLang() });
  },

  async getReturns() {
    return returnsService.listMine();
  },

  createReturn(payload) {
    return returnsService.create(payload);
  },

  async getSettings() {
    const data = await settingsService.getSettings();
    return Array.isArray(data) ? data : Object.entries(data || {}).map(([key, value]) => ({ key, value }));
  },

  // The API has no countries; cities come from /v1/website/cities.
  async getCountries() {
    return [];
  },

  async getCities(params = {}) {
    return settingsService.getCities(params).catch(() => []);
  },

  updateProfile(payload) {
    return api.post('/v1/website/profile', toProfilePayload(payload)).then(unwrap);
  },

  changePassword(payload) {
    return api.put('/v1/website/profile/password', payload).then(unwrap);
  },

  /** Cancels a pending or processing order (POST /v1/website/orders/{id}/cancel); the paid amount goes back to the wallet. */
  cancelOrder(id, reason = '') {
    const body = String(reason || '').trim() ? { reason: String(reason).trim().slice(0, 500) } : {};
    return api.post(`/v1/website/orders/${encodeURIComponent(String(id))}/cancel`, body).then(unwrap);
  },

  /** Removes the customer's avatar (DELETE /v1/website/profile/avatar). */
  deleteAvatar() {
    return api.delete('/v1/website/profile/avatar').then(unwrap);
  },

  getAddress(id) {
    return api.get(`/v1/website/addresses/${encodeURIComponent(String(id))}`).then((response) => normalizeAddress(unwrap(response)));
  },

  submitReview(payload) {
    return api.post('/v1/website/reviews', payload);
  },

  createAddress(payload) {
    return api.post('/v1/website/addresses', toAddressPayload(payload)).then((response) => normalizeAddress(unwrap(response)));
  },

  updateAddress(id, payload) {
    return api.put(`/v1/website/addresses/${encodeURIComponent(String(id))}`, toAddressPayload(payload)).then((response) => normalizeAddress(unwrap(response)));
  },

  setDefaultAddress(id) {
    return api.patch(`/v1/website/addresses/${encodeURIComponent(String(id))}/set-default`).then((response) => normalizeAddress(unwrap(response)));
  },

  deleteAddress(id) {
    return api.delete(`/v1/website/addresses/${encodeURIComponent(String(id))}`);
  },

};
