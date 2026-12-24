import { computed, onUnmounted, ref } from 'vue';
import settingsService from '../../../services/settingsService';
import { booleanSetting, firstSetting, numericSetting, settingsToObject, vatPercentage } from '../../../utils/siteSettings';
import { profileService } from '../../profile/services/profileService';
import { walletService } from '../../../services/walletService';
import { walletBalanceOf } from '../../../domain/wallet/customerWallet';

export function useCheckoutData({
  state,
  cartState,
  authState,
}) {
  const {
    addressTab,
    saveToMyAddresses,
    addressesLoading,
    loading,
    customerInfo,
    savedAddresses,
    selectedAddressId,
    cityShippingRate,
    settings,
    walletBalance,
    freeDeliveryThreshold,
    shippingCost,
    taxRate,
  } = state;

  const displayAddresses = computed(() => savedAddresses.value || []);
  // QA V4 2026-12-18 (item 01): true once the shipping / VAT settings came from the server in this visit. Without them
  // the page priced shipping with its built-in 0 and sent shipping_cost: 0 with the order.
  const settingsFromServer = ref(false);

  const fetchCityShippingRate = async (cityId) => {
    if (!cityId || !settings.value.enable_city_shipping) {
      cityShippingRate.value = 0;
      return;
    }

    cityShippingRate.value = settings.value.default_city_shipping_rate;
  };

  const selectAddress = (address) => {
    if (!address) return;
    selectedAddressId.value = address.id;
    customerInfo.value.name = address.recipient_name || address.full_name || address.name || customerInfo.value.name;
    customerInfo.value.phone = address.phone || customerInfo.value.phone;
    customerInfo.value.address = address.address || '';
    customerInfo.value.city = address.city?.name || address.city_name || address.city || '';
    customerInfo.value.country = address.country?.name || (typeof address.country === 'string' ? address.country : '') || '';
    customerInfo.value.country_id = address.country_id ?? address.country?.id ?? 1;
    customerInfo.value.city_id = address.city_id ?? address.city?.id ?? 1;
    customerInfo.value.notes = address.notes || '';

    if (customerInfo.value.city_id && settings.value.enable_city_shipping) {
      fetchCityShippingRate(customerInfo.value.city_id);
    }
  };

  const switchToSavedAddresses = () => {
    addressTab.value = 'saved';
    if (!selectedAddressId.value && displayAddresses.value.length > 0) {
      selectAddress(displayAddresses.value[0]);
    }
  };

  const clearAddressFields = () => {
    selectedAddressId.value = null;
    customerInfo.value = {
      ...customerInfo.value,
      name: '',
      phone: '',
      address: '',
      notes: '',
      city_id: '',
      city: '',
      region: '',
    };
  };

  const switchToOtherRecipient = () => {
    addressTab.value = 'other';
    clearAddressFields();
    saveToMyAddresses.value = false;
  };

  const switchToNewAddress = () => {
    addressTab.value = 'new';
    clearAddressFields();
    saveToMyAddresses.value = true;
  };

  const fetchUserData = async () => {
    if (!authState.token) {
      addressesLoading.value = false;
      return;
    }

    const user = authState.user || {};
    customerInfo.value.name = user.name || '';
    customerInfo.value.phone = user.phone || '';
    customerInfo.value.email = user.email || '';
    customerInfo.value.country = '';
    customerInfo.value.country_id = null;
    selectedAddressId.value = null;
    addressTab.value = 'saved';

    try {
      // Checkout must use the same persisted customer addresses as the profile
      // page instead of silently falling back to an empty address list.
      savedAddresses.value = await profileService.getAddresses();
      // The checkout always opens on "عنواني" with the first saved address selected; with none it shows
      // the "add a new address" empty state.
      if (savedAddresses.value.length > 0) switchToSavedAddresses();
    } catch (error) {
      savedAddresses.value = [];
      console.warn('Checkout saved addresses unavailable; using manual address entry', error?.message);
    } finally {
      addressesLoading.value = false;
    }
  };

  // True when the payload really carries the shipping settings (a 200 with data: null / {} / no shipping field does not).
  const applySiteSettings = (rawSettings) => {
    if (!rawSettings) return false;
    const siteSettings = settingsToObject(rawSettings);
    const threshold = firstSetting(siteSettings, 'free_delivery_threshold');
    const shipping = firstSetting(siteSettings, 'default_shipping_cost', 'shipping_cost');
    const vat = firstSetting(siteSettings, 'vat_percentage', 'tax_rate');
    const defaultCityRate = firstSetting(siteSettings, 'default_city_shipping_rate');

    settings.value.enable_city_shipping = booleanSetting(firstSetting(siteSettings, 'enable_city_shipping'));
    settings.value.use_city_specific_rates = booleanSetting(firstSetting(siteSettings, 'use_city_specific_rates'));
    settings.value.default_city_shipping_rate = numericSetting(defaultCityRate, 0);
    if (threshold !== undefined) freeDeliveryThreshold.value = numericSetting(threshold, freeDeliveryThreshold.value);
    if (shipping !== undefined) shippingCost.value = numericSetting(shipping, shippingCost.value);
    if (vat !== undefined) taxRate.value = vatPercentage(vat, taxRate.value);
    return shipping !== undefined && shipping !== null && shipping !== '';
  };

  const fetchSettings = async () => {
    // Seed immediately from any fresh cached settings so first paint matches /cart
    // instead of waiting on the network or showing stale store defaults.
    const cached = settingsService.peekSettings();
    if (cached) applySiteSettings(cached);

    try {
      // VAT and shipping decide the total: always fetch the current values with a generous timeout.
      const response = await settingsService.getSettings({ retries: 1, cache: false, timeout: 10000 });
      settingsFromServer.value = applySiteSettings(response) === true;
    } catch (error) {
      // Keep the seeded/store settings when the public settings endpoint is unavailable.
      console.warn('Checkout settings unavailable; using checkout defaults', error?.message);
    }
  };

  // The customer's real balance. A visitor, a failed request or a server without the wallet route reads as 0
  // (checkout goes on without the wallet). With nothing left to spend, "pay with wallet" is switched off.
  const fetchWalletBalance = async () => {
    if (!authState.token) {
      walletBalance.value = 0;
    } else {
      try {
        walletBalance.value = walletBalanceOf(await walletService.getWallet());
      } catch (error) {
        walletBalance.value = 0;
        console.warn('Checkout wallet unavailable; continuing without it', error?.response?.status || error?.message);
      }
    }
    if (walletBalance.value <= 0 && state.useWallet) state.useWallet.value = false;
  };

  const handlePageShow = (event) => {
    if (event.persisted) {
      cartState.syncWithToken();
      loading.value = false;
    }
  };

  onUnmounted(() => {
    window.removeEventListener('pageshow', handlePageShow);
  });

  return {
    displayAddresses,
    selectAddress,
    switchToSavedAddresses,
    switchToOtherRecipient,
    switchToNewAddress,
    fetchUserData,
    fetchSettings,
    settingsFromServer,
    fetchCityShippingRate,
    fetchWalletBalance,
    handlePageShow,
  };
}
