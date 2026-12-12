import { normalizeSiteProduct } from '../../services/siteDataMappers.js';
import { visibleProducts } from '../../utils/catalogVisibility.js';

// The short copy inside an offer carries `price` and `final_price` but not the product's `discount` object, which
// is what marks a price as discounted: without it the card would show the old price.
const withOfferDiscount = (product, rule) => {
  const price = Number(product.price);
  const final = Number(product.final_price);
  if (product.discount || !(final > 0 && final < price)) return product;
  return { ...product, discount: { type: rule?.type || 'percentage', value: rule?.value, amount_saved: price - final } };
};

/**
 * The products of an offer as product cards read them: the catalog's copy of each (`catalog` is already normalized),
 * or, for a product the catalog list does not carry, the short copy inside the offer.
 */
export const offerProductsFrom = (offer, catalog = []) => {
  const byId = new Map(catalog.map((product) => [String(product.id), product]));
  const list = (offer?.items || []).map(({ id, product }) => {
    if (byId.has(String(id))) return byId.get(String(id));
    if (!product || product.is_active === false) return null;
    const image = product.primary_image?.image_url || product.primary_image?.url || product.primary_image;
    return normalizeSiteProduct({ ...withOfferDiscount(product, offer.discount), id, images: image ? [image] : [] });
  }).filter(Boolean);
  return visibleProducts(list);
};
