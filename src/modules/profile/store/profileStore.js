import { defineStore } from 'pinia';
import { profileService } from '../services/profileService';
import { authState } from '../../../store/auth';
import { currentLang, pickText } from '../../../utils/localeText.js';
import { customerNotifications, markRead } from '../../../domain/notifications/customerNotifications.js';

const normalizeNotification = (notification, { localized, formatDate }) => ({
  id: notification.id,
  title: notification.title || notification.message || localized(notification, 'title'),
  link: notification.link || '',
  time: notification.time || (notification.created_at ? formatDate(notification.created_at) : pickText('اليوم', 'Today')),
  is_read: !!notification.is_read,
});

export const useProfileStore = defineStore('profileFeature', {
  state: () => ({
    user: null,
    loadingData: false,
    addressesList: [],
    ordersList: [],
    ordersFailed: false,
    notificationsList: [],
    returnsList: [],
    // The orders and the returns were both asked for once: before that, a returned order would look returnable.
    returnsReady: false,
    countries: [],
    cities: [],
  }),

  getters: {
    notificationCount: (state) => state.notificationsList.filter((notification) => !notification.is_read).length,
  },

  actions: {
    async load({ localized, formatDate }) {
      this.loadingData = true;
      // Resolve the profile first so order/return ownership checks have the
      // current customer id before their requests are normalized in parallel.
      const userResult = await Promise.allSettled([profileService.getUser()]).then(([result]) => result);
      if (userResult.status === 'fulfilled') {
        this.user = userResult.value;
        authState.user = userResult.value;
        try {
          localStorage.setItem('c_user', JSON.stringify(userResult.value || {}));
        } catch {
          // Storage can be unavailable in private/embedded browser contexts.
        }
      }

      const [addressesResult, ordersResult, feedResult, returnsResult] = await Promise.allSettled([
        profileService.getAddresses(),
        profileService.getOrders(),
        profileService.getPublicFeed(),
        profileService.getReturns(),
      ]);

      this.addressesList = addressesResult.status === 'fulfilled' ? addressesResult.value : [];
      this.ordersList = ordersResult.status === 'fulfilled' ? ordersResult.value : [];
      this.ordersFailed = ordersResult.status !== 'fulfilled';
      // Returns that cannot be read leave the list empty; the server still refuses a second return (422).
      this.returnsList = returnsResult.status === 'fulfilled' ? returnsResult.value : [];
      this.returnsReady = true;
      this.notificationsList = customerNotifications(
        this.ordersList,
        feedResult.status === 'fulfilled' ? feedResult.value : [],
        currentLang(),
        this.returnsList,
      ).map((notification) => normalizeNotification(notification, { localized, formatDate }));
      this.loadingData = false;
      return this.user;
    },

    getCountries() {
      return profileService.getCountries();
    },

    getCities(params) {
      return profileService.getCities(params);
    },

    getSettings() {
      return profileService.getSettings();
    },

    async fetchNotifications({ localized, formatDate }) {
      const [ordersResult, feedResult, returnsResult] = await Promise.allSettled([profileService.getOrders(), profileService.getPublicFeed(), profileService.getReturns()]);
      if (ordersResult.status === 'fulfilled') {
        this.ordersList = ordersResult.value;
        this.ordersFailed = false;
      }
      if (returnsResult.status === 'fulfilled') this.returnsList = returnsResult.value;
      this.notificationsList = customerNotifications(this.ordersList, feedResult.status === 'fulfilled' ? feedResult.value : [], currentLang(), this.returnsList)
        .map((notification) => normalizeNotification(notification, { localized, formatDate }));
    },

    // Read state is kept in this browser (the API has no notifications endpoint).
    markAllNotificationsRead() {
      this.notificationsList.forEach((notification) => { notification.is_read = true; });
      markRead(this.notificationsList.map((notification) => notification.id));
    },

    markNotificationRead(notification) {
      if (!notification || notification.is_read) return;
      notification.is_read = true;
      markRead([notification.id]);
    },

    updateProfile(payload) {
      return profileService.updateProfile(payload).then((user) => {
        this.user = user;
        return user;
      });
    },

    changePassword(payload) {
      return profileService.changePassword(payload);
    },

    /** Cancels an order, then reads the orders again so every list shows its new status. */
    async cancelOrder(id, reason) {
      const result = await profileService.cancelOrder(id, reason);
      try { this.ordersList = await profileService.getOrders(); } catch { /* the next refresh picks it up */ }
      return result;
    },

    submitReview(payload) {
      return profileService.submitReview(payload);
    },

    createAddress(payload) {
      return profileService.createAddress(payload);
    },

    updateAddress(id, payload) {
      return profileService.updateAddress(id, payload);
    },

    setDefaultAddress(id) {
      return profileService.setDefaultAddress(id);
    },

    deleteAddress(id) {
      return profileService.deleteAddress(id);
    },

    // The list as the server has it, after any change (ids, the default flag), so a reload shows the same thing.
    async refreshAddresses() {
      this.addressesList = await profileService.getAddresses();
      return this.addressesList;
    },

    createReturn(payload) {
      return profileService.createReturn(payload);
    },

    /** The orders and the returns again, after a return was sent. */
    async refreshReturns() {
      const [ordersResult, returnsResult] = await Promise.allSettled([profileService.getOrders(), profileService.getReturns()]);
      if (ordersResult.status === 'fulfilled') {
        this.ordersList = ordersResult.value;
        this.ordersFailed = false;
      }
      if (returnsResult.status === 'fulfilled') this.returnsList = returnsResult.value;
    },
  },
});
