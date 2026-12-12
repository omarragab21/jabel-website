import { computed, ref, watch } from 'vue';
import api from '../../../config/axios';
import { offerSavingFrom, quoteItems } from '../../../domain/offers/offerQuote.js';

/**
 * Asks the server what the cart's offers take off, again whenever the cart changes. Needs a signed-in customer; when
 * the quote cannot be read the checkout simply shows no extra saving (the server still applies it to the order).
 */
export function useOfferQuote({ cartState, authState, couponCode = () => null }) {
  const quote = ref(null);
  // The applied code goes along, so the server calculates the order the way it will be placed.
  const request = computed(() => {
    const items = authState.user ? quoteItems(cartState.items) : [];
    return items.length ? JSON.stringify({ items, ...(couponCode() ? { coupon_code: couponCode() } : {}) }) : '';
  });

  let latest = 0;
  const ask = (body) => api.post('/v1/website/orders/calculate', body);
  watch(request, async (value) => {
    const run = latest += 1;
    quote.value = null;
    if (!value) return;
    const body = JSON.parse(value);
    try {
      // A code the server refuses must not hide the offers' saving.
      const { data } = await ask(body).catch((error) => {
        if (!body.coupon_code || error?.response?.status !== 422) throw error;
        return ask({ items: body.items });
      });
      if (run === latest) quote.value = data?.data || null;
    } catch {
      /* no quote: nothing extra is shown */
    }
  }, { immediate: true });

  const savingFor = (siteSubtotal) => offerSavingFrom(quote.value, siteSubtotal);
  return { quote, savingFor };
}
