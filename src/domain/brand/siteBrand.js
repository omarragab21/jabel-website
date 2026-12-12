// Brands (العلامات التجارية) as the store site reads them:
//   GET /v1/website/brands            active brands (is_featured, with_products_only, per_page)
//   GET /v1/website/brands/{id}       one brand
//   GET /v1/website/brands/{id}/categories   the categories that have products of the brand
//   GET /v1/website/products/all-products?brand_id=   products of one brand
// A product carries its brand as `brand` (null when it has none). The server's exact shape is read tolerantly:
// names may come as translations, as <field>_ar / <field>_en, or as a plain string in the request language.

const isSet = (value) => value !== undefined && value !== null && value !== '';
const text = (value) => (typeof value === 'string' ? value.trim() : '');
const firstText = (...values) => values.map(text).find(Boolean) || '';

const normalizeId = (value) => {
  if (!isSet(value)) return value;
  const asText = String(value).trim();
  const number = Number(asText);
  return Number.isFinite(number) && asText === String(number) ? number : value;
};

const isOn = (value) => !(value === false || value === 0 || value === '0' || value === 'false' || value === null || value === undefined);

const logoOf = (raw) => {
  const candidate = raw.logo_url ?? raw.logo ?? raw.image_url ?? raw.image;
  if (!candidate) return '';
  if (typeof candidate === 'string') return candidate;
  return candidate.url || candidate.image_url || candidate.path || '';
};

/** One brand from the API, with both language names so the page can follow the chosen language. */
export const normalizeSiteBrand = (raw = {}) => {
  if (!raw || typeof raw !== 'object') return null;
  const translations = raw.translations || {};
  const fromObject = raw.name && typeof raw.name === 'object' ? raw.name : {};
  const nameI18n = {
    ar: firstText(translations.ar?.name, raw.name_i18n?.ar, raw.name_ar, fromObject.ar, typeof raw.name === 'string' ? raw.name : ''),
    en: firstText(translations.en?.name, raw.name_i18n?.en, raw.name_en, fromObject.en, typeof raw.name === 'string' ? raw.name : ''),
  };
  const descriptionI18n = {
    ar: firstText(translations.ar?.description, raw.description_i18n?.ar, raw.description_ar, typeof raw.description === 'string' ? raw.description : ''),
    en: firstText(translations.en?.description, raw.description_i18n?.en, raw.description_en, typeof raw.description === 'string' ? raw.description : ''),
  };
  return {
    ...raw,
    id: normalizeId(raw.id ?? raw.brand_id),
    name_i18n: nameI18n,
    name_ar: nameI18n.ar,
    name_en: nameI18n.en,
    description_i18n: descriptionI18n,
    slug: firstText(raw.slug, raw.slug_en, raw.slug_ar),
    logo: logoOf(raw),
    is_active: isOn(raw.is_active ?? true),
    is_featured: isOn(raw.is_featured ?? false),
    sort_order: Number(raw.sort_order) || 0,
    products_count: Number(raw.products_count ?? raw.products_count_total ?? 0) || 0,
  };
};

/** The brand's name in the chosen language, falling back to the other one. */
export const brandName = (brand, lang = 'ar') => {
  if (!brand) return '';
  const i18n = brand.name_i18n || {};
  return (lang === 'en' ? firstText(i18n.en, i18n.ar) : firstText(i18n.ar, i18n.en)) || firstText(brand.name);
};

export const brandDescription = (brand, lang = 'ar') => {
  const i18n = brand?.description_i18n || {};
  return lang === 'en' ? firstText(i18n.en, i18n.ar) : firstText(i18n.ar, i18n.en);
};

/** The product's brand as a normalized brand, or null (`brand: null`, or only a brand_id with no brand object). */
export const productBrand = (product) => {
  const raw = product?.brand;
  if (raw && typeof raw === 'object') return normalizeSiteBrand(raw);
  const id = product?.brand_id ?? (isSet(raw) ? raw : null);
  return isSet(id) ? normalizeSiteBrand({ id }) : null;
};

export const productBrandId = (product) => {
  const brand = productBrand(product);
  return brand && isSet(brand.id) ? String(brand.id) : '';
};

/** Products of one brand; no brand chosen keeps every product. */
export const filterByBrand = (products = [], brandId) => {
  if (!isSet(brandId)) return products;
  const wanted = String(brandId);
  return products.filter((product) => productBrandId(product) === wanted);
};

/** { brandId: number of products } over a product list. */
export const brandCounts = (products = []) => products.reduce((counts, product) => {
  const id = productBrandId(product);
  if (id) counts[id] = (counts[id] || 0) + 1;
  return counts;
}, {});

/** Brands the store should list: active ones, in the dashboard's order (sort_order, then name). */
export const visibleBrands = (brands = []) => brands
  .filter((brand) => brand && isSet(brand.id) && brand.is_active)
  .sort((a, b) => (a.sort_order - b.sort_order) || brandName(a, 'ar').localeCompare(brandName(b, 'ar'), 'ar'));

/** The brands to list, with the number of products each has (from the products themselves when the API gives no count). */
export const brandsWithCounts = (brands = [], products = []) => {
  const counts = brandCounts(products);
  return brands.map((brand) => ({
    ...brand,
    products_count: counts[String(brand.id)] ?? brand.products_count ?? 0,
  }));
};

/** The products page of a brand. */
export const brandProductsLink = (brand) => (isSet(brand?.id) ? `/products?brand_id=${encodeURIComponent(brand.id)}` : '/products');

export const parseBrandQuery = (value) => {
  const id = Number.parseInt(Array.isArray(value) ? value[0] : value, 10);
  return Number.isFinite(id) && id > 0 ? id : null;
};
