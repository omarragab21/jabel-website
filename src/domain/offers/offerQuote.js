// "Buy X get Y" free items are worked out by the server (POST /v1/website/orders/calculate). Product prices on the
// site already carry any percentage / amount offer, so what is left to take off is the difference between the site's
// subtotal and the server's subtotal after offers.

import { addonsPayload, lineAddons } from '../cart/cartAddons.js';

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

/** The cart lines as the API takes them: one line per product, whole quantities, with the line's add-ons. */
export const quoteItems = (cartItems = []) => {
  const lines = new Map();
  cartItems.forEach((item) => {
    const id = Number(item.variant_id ?? item.id);
    if (!Number.isInteger(id) || id <= 0) return;
    const addons = addonsPayload(lineAddons(item));
    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const existing = lines.get(id);
    if (existing) {
      existing.quantity += quantity;
      if (!existing.addons && addons.length) existing.addons = addons;
    } else lines.set(id, { product_id: id, quantity, ...(addons.length ? { addons } : {}) });
  });
  return [...lines.values()];
};

/** The extra amount the server takes off for offers, never below 0 or above the site's subtotal. */
export const offerSavingFrom = (quote, siteSubtotal) => {
  const gross = Number(quote?.gross_subtotal);
  const offer = Number(quote?.offer_discount);
  const subtotal = Number(siteSubtotal) || 0;
  if (!Number.isFinite(gross) || !Number.isFinite(offer) || offer <= 0) return 0;
  return roundMoney(Math.min(subtotal, Math.max(0, subtotal - (gross - offer))));
};
