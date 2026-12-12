// A discount code may be marked "not with offers" (`can_combine_with_offers`).

/** Whether any cart line is in a running offer, as the API marks the product. */
export const cartHasOffer = (items = []) => items.some((item) => Boolean(item?.has_offer || item?.offer));

const saysNo = (flag) => flag === false || flag === 0 || flag === '0';

/**
 * Whether the code must be refused for this cart: it has offer products and either the code is marked as not
 * combinable, or the server's own order calculation (`quote`, made with the code) takes nothing off for it.
 */
export const couponBlockedByOffers = ({ items, applied, quote } = {}) => {
  if (!cartHasOffer(items)) return false;
  if (saysNo(applied?.can_combine_with_offers)) return true;
  return Boolean(quote) && quote.coupon_discount !== undefined && !(Number(quote.coupon_discount) > 0);
};

/** Whether the server's refusal of a code is about offers. */
export const refusedForOffers = (text) => /combine|with (an )?offer|offer(ed)? (product|item)|العروض/i.test(String(text || ''));
