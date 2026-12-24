import { getPresetColorHex, normalizeHexColor } from '../../constants/colors.js';
import { isColorAttribute } from '../../utils/productAttributes.js';

// A product is one page with several variants (SKUs): GET /v1/website/products/{id} returns
//   variants: [{ id, price, discount_price, final_price, has_discount, number (stock), is_main, is_active,
//                attributes: { "<group>": [{ id, name, value_code }] }, images: [...] }]
// The customer chooses an option per group (colour, size, pack...) on the product page itself; the chosen
// options always match one variant, which sets the price, stock and pictures, and is what the cart and the
// order carry (an order item's product_id is the variant id).

const HEX_CODE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const optionsOf = (attributes) => {
  if (!attributes || typeof attributes !== 'object' || Array.isArray(attributes)) return [];
  return Object.entries(attributes).flatMap(([group, values]) => (Array.isArray(values) ? values : [])
    .filter((value) => value && typeof value === 'object' && value.id !== undefined && value.id !== null)
    .map((value) => ({
      group: String(group).trim(),
      id: Number(value.id),
      name: String(value.name ?? '').trim(),
      value_code: value.value_code ?? null,
    }))
    .filter((option) => Number.isFinite(option.id) && option.name));
};

const imageUrlOf = (image) => (typeof image === 'string' ? image : (image?.image_url || image?.url || image?.image || ''));

/** Stock of a variant: undefined when the API did not send one (then it is treated as available). */
const stockOf = (raw) => {
  const value = raw?.number ?? raw?.stock ?? raw?.quantity;
  if (value === undefined || value === null || value === '' || !Number.isFinite(Number(value))) return undefined;
  return Number(value);
};

export const variantInStock = (variant) => variant && (variant.stock === undefined || variant.stock > 0);

export const normalizeVariant = (raw = {}, product = {}) => {
  const price = toNumber(raw.price, toNumber(product.price));
  const final = toNumber(raw.final_price ?? raw.discount_price, price);
  const salePrice = final > 0 && final < price ? final : price;
  return {
    id: Number(raw.id),
    is_main: raw.is_main === true || raw.is_main === 1,
    is_active: raw.is_active !== false && raw.is_active !== 0,
    price,
    sale_price: salePrice,
    has_discount: salePrice < price,
    discount_percent: salePrice < price && price > 0 ? ((price - salePrice) / price) * 100 : 0,
    stock: stockOf(raw),
    options: optionsOf(raw.attributes),
    images: (Array.isArray(raw.images) ? raw.images : []).map(imageUrlOf).filter(Boolean),
    // Extras the shop offers with this variant (e.g. gift wrapping); see domain/cart/cartAddons.js.
    addons: Array.isArray(raw.addons) ? raw.addons : (Array.isArray(product.addons) ? product.addons : []),
  };
};

const startsWithNumber = (option) => /^\d+(\.\d+)?/.test(option.name);

/**
 * { variants, groups, hasChoices }
 * groups: [{ key, name, isColor, options: [{ id, name, value_code, hex }] }] in API order.
 * hasChoices: the customer has something to choose (more than one active variant).
 */
export const buildVariantModel = (product) => {
  if (!product) return { variants: [], groups: [], hasChoices: false };
  const source = Array.isArray(product.variants) && product.variants.length ? product.variants : [product];
  const variants = source.map((raw) => normalizeVariant(raw, product)).filter((variant) => variant.is_active && Number.isFinite(variant.id));

  const groupMap = new Map();
  variants.forEach((variant) => variant.options.forEach((option) => {
    if (!groupMap.has(option.group)) groupMap.set(option.group, new Map());
    const options = groupMap.get(option.group);
    if (!options.has(option.id)) options.set(option.id, option);
  }));

  const groups = [...groupMap.entries()].map(([name, optionMap]) => {
    const options = [...optionMap.values()];
    const isColor = options.every((option) => HEX_CODE.test(String(option.value_code ?? ''))) || isColorAttribute({ name });
    const ordered = !isColor && options.length > 1 && options.every(startsWithNumber)
      ? [...options].sort((a, b) => parseFloat(a.name) - parseFloat(b.name))
      : options;
    return {
      key: name,
      name,
      isColor,
      options: ordered.map((option) => ({
        ...option,
        hex: isColor ? (normalizeHexColor(option.value_code) || getPresetColorHex(option.name) || null) : null,
      })),
    };
  });

  return { variants, groups, hasChoices: variants.length > 1 && groups.some((group) => group.options.length > 1) };
};

/** { [group]: optionId } of a variant. */
export const selectionOfVariant = (variant) => Object.fromEntries((variant?.options || []).map((option) => [option.group, option.id]));

/** The variant the page opens on: the main one when it is in stock, else the first one in stock, else the main. */
export const defaultVariant = (model) => {
  const { variants } = model;
  const main = variants.find((variant) => variant.is_main) || variants[0];
  if (!main || variantInStock(main)) return main || null;
  return variants.find(variantInStock) || main;
};

/** The variant that has exactly the chosen options (null when the combination does not exist). */
export const resolveVariant = (model, selection) => (
  model.variants.find((variant) => variant.options.every((option) => selection?.[option.group] === option.id)) || null
);

/**
 * The selection after the customer picks an option. When the new combination exists it is used as it is;
 * otherwise the closest variant that has the picked option wins (most other choices kept, in stock first).
 */
export const chooseVariantOption = (model, selection, groupKey, optionId) => {
  const next = { ...selection, [groupKey]: optionId };
  if (resolveVariant(model, next)) return next;
  const candidates = model.variants.filter((variant) => variant.options.some((option) => option.group === groupKey && option.id === optionId));
  if (!candidates.length) return selection;
  const score = (variant) => variant.options.filter((option) => next[option.group] === option.id).length * 10 + (variantInStock(variant) ? 5 : 0);
  const best = candidates.reduce((winner, variant) => (score(variant) > score(winner) ? variant : winner));
  return selectionOfVariant(best);
};

/** True when some variant with this option is in stock (an option with none is shown as sold out). */
export const optionHasStock = (model, groupKey, optionId) => model.variants.some((variant) => (
  variantInStock(variant) && variant.options.some((option) => option.group === groupKey && option.id === optionId)
));

/**
 * Every picture of every variant, for the «Product images» gallery under the page:
 * [{ src, variantId, label }], each picture once, in the order the options are shown on the page
 * (30 ml, 50 ml, 250 ml...); variants without options keep their order with the main one first.
 * `label` names the variant by its options ("50 ml", "Red / M"); it is '' for a variant without options.
 */
export const variantGallery = (model) => {
  const variants = Array.isArray(model?.variants) ? model.variants : [];
  const groups = Array.isArray(model?.groups) ? model.groups : [];
  const rank = (variant) => groups.map((group) => {
    const option = variant.options.find((item) => item.group === group.key);
    const index = option ? group.options.findIndex((item) => item.id === option.id) : -1;
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  });
  const compare = (a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    for (let i = 0; i < ra.length; i += 1) if (ra[i] !== rb[i]) return ra[i] - rb[i];
    return Number(b.is_main) - Number(a.is_main);
  };
  const ordered = [...variants].sort(compare);
  const seen = new Set();
  return ordered.flatMap((variant) => variant.images
    .filter((src) => src && !seen.has(src) && seen.add(src))
    .map((src) => ({
      src,
      variantId: variant.id,
      label: variant.options.map((option) => option.name).join(' / '),
    })));
};

/**
 * The product as the page and the cart see it for the chosen variant: the variant's price, offer price,
 * stock and pictures, plus `variant_id` (what an order item carries) and `selectedOptions` (what the cart shows).
 */
export const applyVariant = (product, variant, model) => {
  if (!product || !variant) return product;
  const options = variant.options;
  const selectedOptions = model?.hasChoices || options.length
    ? options.map((option) => ({
      id: option.id,
      group: { ar: option.group, en: option.group },
      name: { ar: option.name, en: option.name },
      value_code: option.value_code,
      hex: model?.groups.find((group) => group.key === option.group)?.options.find((item) => item.id === option.id)?.hex || null,
    }))
    : [];
  return {
    ...product,
    variant_id: variant.id,
    price: variant.price,
    sale_price: variant.sale_price,
    // The product's own API prices must not survive: the add-to-cart dialog reads final_price first,
    // so a 10 variant of a 20 product showed 20 there.
    final_price: variant.sale_price,
    discount_price: variant.has_discount ? variant.sale_price : null,
    has_discount: variant.has_discount,
    discount: variant.discount_percent,
    discount_info: variant.has_discount
      ? { ...(product.discount_info || {}), type: product.discount_info?.type || 'percentage', amount_saved: variant.price - variant.sale_price, value: product.discount_info?.type === 'fixed' ? variant.price - variant.sale_price : variant.discount_percent }
      : null,
    stock: variant.stock,
    quantity: variant.stock,
    ...(variant.images.length ? { images: variant.images, image: variant.images[0] } : {}),
    addons: variant.addons || [],
    selectedOptions,
  };
};

/** The order item `description` for a variant line (the API takes plain text): "Volume: 150 ml, Colour: Red". */
export const describeVariantOptions = (selectedOptions, lang = 'ar') => (Array.isArray(selectedOptions) ? selectedOptions : [])
  .map((option) => {
    const pick = (value) => (value && typeof value === 'object' ? (value[lang] || value.ar || value.en || '') : String(value ?? ''));
    const group = pick(option.group);
    const name = pick(option.name);
    return name ? (group ? `${group}: ${name}` : name) : '';
  })
  .filter(Boolean)
  .join(', ');
