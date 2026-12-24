// "Buy X get Y free" (offer types bundle / combined), counted the way the server's orders/calculate counts it:
// the free pieces are part of the quantity in the cart. Every full group of X + Y pieces of the same variant makes
// Y of them free, at the line's own (already discounted) price, up to the offer's max_free_per_order.
// Checked on staging 2026-12-21: buy 1 get 1 -> 2 pieces 1 free, 3 pieces 1 free, 4 pieces 2 free;
// buy 2 get 1 -> 3 and 4 pieces 1 free, 6 pieces 2 free.

const whole = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : 0;
};

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

/** The buy/get rule of a product or cart line, or null when its offer has none. */
export const buyGetRuleOf = (item) => {
  const offer = item?.offer;
  if (!offer || offer.offer_type === 'discount') return null;
  const rule = offer.buy_get_rule;
  const buy = whole(rule?.buy_quantity);
  const get = whole(rule?.get_quantity);
  if (!buy || !get) return null;
  return { buy, get, max: whole(rule?.max_free_per_order) || null };
};

/** How many of `quantity` pieces are free under `rule`. */
export const freeQuantityFor = (quantity, rule) => {
  if (!rule) return 0;
  const pieces = Math.floor(Number(quantity) || 0);
  const free = Math.floor(pieces / (rule.buy + rule.get)) * rule.get;
  return rule.max ? Math.min(free, rule.max) : free;
};

/** The free pieces of a cart line and what they save: { free, saving }. */
export const lineFreeItems = (item, unitPrice) => {
  const free = freeQuantityFor(item?.quantity, buyGetRuleOf(item));
  const price = Number(unitPrice ?? item?.final_price ?? item?.price) || 0;
  return { free, saving: roundMoney(free * price) };
};

/** What all the cart's free pieces save. `unitPriceOf(item)` gives a line's price for one piece. */
export const cartFreeSaving = (items = [], unitPriceOf = (item) => item?.final_price ?? item?.price) => roundMoney(
  (Array.isArray(items) ? items : []).reduce((sum, item) => sum + lineFreeItems(item, unitPriceOf(item)).saving, 0),
);

/** "1 مجانًا" / "1 free" on a cart line; '' when nothing is free. */
export const freeTag = (free, lang = 'ar') => {
  if (!(free > 0)) return '';
  return lang === 'en' ? `${free} free` : `${free} مجانًا`;
};

/**
 * How to get the free pieces, under the product's price: "أضف 2 إلى السلة وتحصل على 1 منها مجانًا".
 * '' without a rule.
 */
export const buyGetHint = (rule, lang = 'ar') => {
  if (!rule) return '';
  const group = rule.buy + rule.get;
  return lang === 'en'
    ? `Put ${group} in the cart and ${rule.get} of them ${rule.get === 1 ? 'is' : 'are'} free`
    : `أضف ${group} إلى السلة وتحصل على ${rule.get} منها مجانًا`;
};

/**
 * What the cart still needs for the next free piece: "أضف 1 أخرى لتحصل على 1 مجانًا". '' when the quantity
 * already ends a full group, or without a rule, or once the order's free limit is reached.
 */
export const nextFreeHint = (quantity, rule, lang = 'ar') => {
  if (!rule) return '';
  const pieces = Math.floor(Number(quantity) || 0);
  if (rule.max && freeQuantityFor(pieces, rule) >= rule.max) return '';
  const group = rule.buy + rule.get;
  const missing = (group - (pieces % group)) % group;
  if (!missing) return '';
  return lang === 'en'
    ? `Add ${missing} more to get ${rule.get} free`
    : `أضف ${missing} أخرى لتحصل على ${rule.get} مجانًا`;
};
