export const hasVariantAttributes = (attributes) => (
  Boolean(attributes)
  && typeof attributes === 'object'
  && Object.keys(attributes).length > 0
);

export const createCartItemKey = (productId, attributes) => {
  if (!hasVariantAttributes(attributes)) return null;

  const attributesKey = Object.keys(attributes)
    .sort()
    .map((key) => `${key}:${attributes[key]}`)
    .join('|');

  return `${productId}_${attributesKey}`;
};

export const normalizeCartItems = (items) => items
  .filter((item) => item && typeof item === 'object' && item.id !== null && item.id !== undefined)
  .map((item) => {
    const normalizedItem = {
      ...item,
      quantity: Math.min(999, Math.max(1, Math.floor(Number(item.quantity) || 1))),
    };

    if (hasVariantAttributes(item.selectedAttributes)) {
      normalizedItem.selectedAttributes = item.selectedAttributes;
      normalizedItem.cart_item_key = item.cart_item_key
        || createCartItemKey(item.id, item.selectedAttributes);
    } else if (item.cart_item_key) {
      normalizedItem.cart_item_key = item.cart_item_key;
    }

    return normalizedItem;
  });

/**
 * A cart line refreshed from the latest product (GET /products/{id}, with its variants). The line keeps ITS
 * variant: the variant's current price, offer and stock are applied, so a line of the 40-tablet pack never turns
 * into the 20-tablet pack's price. A line whose variant was deleted or switched off becomes unavailable.
 * Lines saved before variants existed (no variant_id) take the product's main variant.
 */
export const hydrateCartLine = (item, product, { buildVariantModel, applyVariant, defaultVariant }) => {
  const model = buildVariantModel(product);
  const wanted = item.variant_id ?? null;
  const variant = wanted !== null ? model.variants.find((entry) => entry.id === Number(wanted)) : defaultVariant(model);
  if (wanted !== null && !variant) return { ...item, unavailable: true };
  const fresh = variant ? applyVariant(product, variant, model) : product;
  const { unavailable: _unavailable, ...rest } = fresh;
  return {
    ...rest,
    quantity: item.quantity,
    ...(item.offer_id ? { offer_id: item.offer_id } : {}),
    ...(item.selectedAttributes && typeof item.selectedAttributes === 'object' ? { selectedAttributes: item.selectedAttributes } : {}),
    // The variant's option labels as the API sends them now (current language); older lines keep theirs.
    selectedOptions: Array.isArray(fresh.selectedOptions) && fresh.selectedOptions.length
      ? fresh.selectedOptions
      : (Array.isArray(item.selectedOptions) ? item.selectedOptions : []),
    ...(item.cart_item_key ? { cart_item_key: item.cart_item_key } : {}),
  };
};
