// The store's offers (العروض): GET /v1/website/offers and /v1/website/offers/{id}, written in the visitor's language.
// An offer is a discount (percentage or amount), "buy X get Y", or both, on its products for a period. The server
// applies the discount to the product's price and works out the free items, so the site only shows the offers.

const positive = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

const toDiscount = (raw) => (raw && positive(raw.value)
  ? {
    id: raw.id,
    type: raw.calculation_type === 'fixed' ? 'fixed' : 'percentage',
    value: positive(raw.value),
    max_discount_amount: positive(raw.max_discount_amount) || null,
  }
  : null);

const toBuyGet = (raw) => (raw && positive(raw.buy_quantity) && positive(raw.get_quantity)
  ? { buy_quantity: Number(raw.buy_quantity), get_quantity: Number(raw.get_quantity) }
  : null);

/** One offer from the API, in the shape the offers page and the home section read. */
export const normalizeSiteOffer = (raw = {}) => {
  const items = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw.items?.data) ? raw.items.data : []);
  const offerType = ['discount', 'bundle', 'combined'].includes(raw.offer_type) ? raw.offer_type : 'discount';
  return {
    id: raw.id,
    offer_type: offerType,
    name: raw.name || '',
    description: raw.description || '',
    discount: offerType === 'bundle' ? null : toDiscount(raw.discount),
    buy_get_rule: offerType === 'discount' ? null : toBuyGet(raw.buy_get_rule),
    image: raw.image || null,
    start_date: raw.start_date || null,
    end_date: raw.end_date || null,
    is_valid_now: raw.is_valid_now,
    // The offer's products: [{ id, product (a short copy, may be missing) }].
    items: items
      .map((item) => ({ id: item?.product_id ?? item?.product?.id, product: item?.product || null }))
      .filter((item) => item.id !== undefined && item.id !== null),
  };
};

const time = (value) => {
  const stamp = value ? new Date(value).getTime() : NaN;
  return Number.isFinite(stamp) ? stamp : null;
};

/**
 * An offer customers can use now. The server's `is_valid_now` wins: a visitor whose clock is behind must not lose an
 * offer the server says has started. The end date is still checked, for a copy kept from an earlier visit.
 */
export const isOfferRunning = (offer, now = Date.now()) => {
  if (!offer || offer.is_valid_now === false) return false;
  const start = time(offer.start_date);
  const end = time(offer.end_date);
  if (offer.is_valid_now !== true && start !== null && now < start) return false;
  if (end !== null && now > end) return false;
  return true;
};

const shown = (value) => Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });

/** "اشترِ 2 واحصل على 1 مجانًا" / "Buy 2 get 1 free"; '' without a rule. */
export const buyGetLabel = (rule, lang = 'ar') => {
  if (!rule?.buy_quantity || !rule?.get_quantity) return '';
  return lang === 'en'
    ? `Buy ${rule.buy_quantity} get ${rule.get_quantity} free`
    : `اشترِ ${rule.buy_quantity} واحصل على ${rule.get_quantity} مجانًا`;
};

/** "خصم 20%" / "20% OFF" / "Buy 2 get 1 free" (or both), in the visitor's language. */
export const offerBadge = (offer, lang = 'ar') => {
  const ar = lang !== 'en';
  const parts = [];
  const discount = offer?.discount;
  if (discount) {
    if (discount.type === 'fixed') parts.push(ar ? `خصم ${shown(discount.value)} د.أ` : `${shown(discount.value)} JOD off`);
    else parts.push(ar ? `خصم ${shown(discount.value)}%` : `${shown(discount.value)}% OFF`);
  }
  const free = buyGetLabel(offer?.buy_get_rule, lang);
  if (free) parts.push(free);
  return parts.join(' + ') || (ar ? 'عرض خاص' : 'Special Offer');
};
