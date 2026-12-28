// The shop's stock limit for the cart. `stock` is the product's (or the chosen variant's) available count; on a
// cart line `quantity` is what the customer asked for. No stock from the API means no limit.
export const stockLimit = (product) => {
  const value = product?.stock;
  if (value === undefined || value === null || value === '' || !Number.isFinite(Number(value))) return Infinity;
  return Math.max(0, Math.floor(Number(value)));
};

/** How many of this product (this variant) the cart already holds, over all its lines. */
export const quantityInCart = (items, product) => (items || [])
  .filter((line) => String(line.id) === String(product?.id) && String(line.variant_id ?? '') === String(product?.variant_id ?? ''))
  .reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);

export const stockLimitMessage = (limit, inCart = 0) => {
  if (limit <= 0) {
    return { ar: 'هذا المنتج غير متوفر حالياً.', en: 'This product is currently out of stock.' };
  }
  const ar = `لا يمكن إضافة أكثر من الكمية المتاحة (${limit}).`;
  const en = `You cannot add more than the available quantity (${limit}).`;
  if (inCart <= 0) return { ar, en };
  return { ar: `${ar} لديك في السلة ${inCart}.`, en: `${en} You already have ${inCart} in your cart.` };
};
