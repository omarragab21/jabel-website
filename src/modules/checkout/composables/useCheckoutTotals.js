import { computed, watch } from 'vue';
import { freeShippingThreshold } from '../../../domain/cart/summaryRows.js';
import { walletCoversTotal, walletSplit } from '../../../domain/wallet/customerWallet.js';

export function useCheckoutTotals({
  cartState,
  settings,
  cityShippingRate,
  freeDeliveryThreshold,
  shippingCost,
  taxRate,
  discountAmount,
  useWallet,
  walletBalance,
  selectedPayment,
  getCartPricing,
  roundMoney,
  // What the server's offers take off beyond the product prices (free items), for a given subtotal.
  offerSavingFor = () => 0,
}) {
  const cartPricing = computed(() => getCartPricing(cartState.items));
  const subtotalWithDiscount = computed(() => cartPricing.value.subtotal);

  const offerSaving = computed(() => offerSavingFor(subtotalWithDiscount.value));

  const taxableAmount = computed(() => roundMoney(
    Math.max(0, subtotalWithDiscount.value - offerSaving.value - discountAmount.value)
  ));

  // 0 (or no value) means the shop has no free-shipping offer; it must not read as "free from 0".
  const qualifiesForFreeShipping = computed(() => {
    const threshold = freeShippingThreshold(freeDeliveryThreshold.value);
    return threshold > 0 && taxableAmount.value >= threshold;
  });

  const shippingAmount = computed(() => {
    if (taxableAmount.value <= 0) return 0;

    if (settings.value.enable_city_shipping) {
      const rate = cityShippingRate.value > 0
        ? cityShippingRate.value
        : settings.value.default_city_shipping_rate;
      return qualifiesForFreeShipping.value ? 0 : roundMoney(rate);
    }

    return qualifiesForFreeShipping.value ? 0 : roundMoney(shippingCost.value);
  });

  const taxAmount = computed(() => roundMoney(
    Math.max(0, taxableAmount.value * (taxRate.value / 100))
  ));

  const grandTotal = computed(() => roundMoney(
    taxableAmount.value + shippingAmount.value + taxAmount.value
  ));

  // The wallet pays min(balance, total); the rest goes to the chosen payment method.
  const walletPaymentSplit = computed(() => walletSplit(grandTotal.value, walletBalance.value, useWallet.value));
  const walletPayment = computed(() => walletPaymentSplit.value.walletPayment);
  const remainingAmount = computed(() => walletPaymentSplit.value.remaining);

  // The API takes the wallet as a payment method for a whole order only (payment_method "wallet"), so the wallet is
  // offered when it covers the total, and switches itself off when a change (coupon, quantity) makes it too small.
  const walletCanPayAll = computed(() => walletCoversTotal(grandTotal.value, walletBalance.value));
  watch(walletCanPayAll, (can) => { if (!can && useWallet.value) useWallet.value = false; });

  const effectivePaymentMethod = computed(() => (
    remainingAmount.value <= 0
      ? (useWallet.value && walletPayment.value > 0 ? 'wallet' : 'cod')
      : (selectedPayment.value === 'card' ? 'card' : 'cod')
  ));

  return {
    subtotalWithDiscount,
    offerSaving,
    taxableAmount,
    shippingAmount,
    taxAmount,
    grandTotal,
    walletPayment,
    remainingAmount,
    walletCanPayAll,
    effectivePaymentMethod,
    cartPricing,
  };
}
