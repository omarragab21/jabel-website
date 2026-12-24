// Product add-ons (e.g. «تغليف كهدية»): extras the shop links to a product variant in the dashboard. The product API
// lists them on each variant (`addons`); the customer ticks them on the product page, an optional text goes with some
// (a gift message), and the order carries them per item as `addons: [{ addon_id, input_value }]`. The server adds the
// price of each add-on to every unit of the line (2 units with a 2.00 gift wrap add 4.00) and does not discount it.

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const text = (value) => String(value ?? '').trim();
const pick = (value, lang) => (value && typeof value === 'object' ? (value[lang] || value.ar || value.en || '') : text(value));

/** The signed price one unit gets from an add-on: +2 for a 2.00 increase, -1 for a 1.00 decrease, 0 when free. */
export const addonUnitPrice = (addon = {}) => {
  const signed = Number(addon.signed_price_impact);
  if (Number.isFinite(signed)) return roundMoney(signed);
  const amount = Math.max(0, Number(addon.price_modifier) || 0);
  if (addon.price_modifier_type === 'increase') return roundMoney(amount);
  if (addon.price_modifier_type === 'decrease') return roundMoney(-amount);
  return 0;
};

/** The add-ons a product variant offers, as the product page shows them (active ones, in their order). */
export const productAddonOptions = (product = {}) => (Array.isArray(product?.addons) ? product.addons : [])
  .filter((addon) => addon && Number.isInteger(Number(addon.id)) && addon.is_active !== false && addon.is_active !== 0)
  .map((addon) => ({
    id: Number(addon.id),
    name: text(addon.name) || pick(addon.translations && { ar: addon.translations.ar?.name, en: addon.translations.en?.name }, 'ar'),
    description: text(addon.description),
    placeholder: text(addon.input_placeholder),
    unitPrice: addonUnitPrice(addon),
    inputType: ['text', 'textarea', 'number', 'date', 'color', 'select'].includes(addon.input_type) ? addon.input_type : 'none',
    inputRequired: addon.is_input_required === true || addon.is_input_required === 1,
    inputMax: Number(addon.input_max_length) > 0 ? Number(addon.input_max_length) : null,
    inputOptions: Array.isArray(addon.input_options) ? addon.input_options.map(text).filter(Boolean) : [],
    sort: Number(addon.sort_order) || 0,
  }))
  .sort((a, b) => a.sort - b.sort || a.id - b.id);

/** Why an add-on's input cannot be accepted ('' when fine): a required text left empty, or one that is too long. */
export const addonInputProblem = (option, value, lang = 'ar') => {
  if (!option || option.inputType === 'none') return '';
  const typed = text(value);
  if (option.inputRequired && !typed) return lang === 'en' ? 'Please fill this in to add it.' : 'يرجى تعبئة هذا الحقل لإضافتها.';
  if (option.inputMax && typed.length > option.inputMax) return lang === 'en' ? `Up to ${option.inputMax} characters.` : `بحد أقصى ${option.inputMax} حرفًا.`;
  return '';
};

/** What a cart line keeps of a chosen add-on: enough to show it, price it and send it with the order. */
export const toCartAddon = (option, value = '') => ({
  id: Number(option.id),
  name: text(option.name),
  unit_price: roundMoney(option.unitPrice ?? addonUnitPrice(option)),
  ...(option.inputType && option.inputType !== 'none' && text(value) ? { input_value: text(value).slice(0, option.inputMax || 2000) } : {}),
});

/** The chosen add-ons of a cart line (lines saved before add-ons existed have none). */
export const lineAddons = (line = {}) => (Array.isArray(line?.cart_addons) ? line.cart_addons : [])
  .filter((addon) => addon && Number.isInteger(Number(addon.id)));

/** One unit's extra price from the line's add-ons. */
export const addonsUnitTotal = (line = {}) => roundMoney(lineAddons(line).reduce((sum, addon) => sum + (Number(addon.unit_price) || 0), 0));

/** The whole line's extra price from its add-ons (per unit × quantity, as the server charges it). */
export const addonsLineTotal = (line = {}) => roundMoney(addonsUnitTotal(line) * Math.max(1, Math.floor(Number(line?.quantity) || 1)));

/** The line's add-ons as the order API takes them. */
export const addonsPayload = (addons = []) => (Array.isArray(addons) ? addons : [])
  .filter((addon) => addon && Number.isInteger(Number(addon.id)))
  .map((addon) => ({ addon_id: Number(addon.id), ...(text(addon.input_value) ? { input_value: text(addon.input_value) } : {}) }));

/**
 * The line's add-ons after the product was read again: names and prices follow the shop's current ones (and the
 * current language); an add-on the variant no longer offers is dropped, as the server would refuse it.
 */
export const refreshLineAddons = (addons = [], offered = null) => {
  const chosen = Array.isArray(addons) ? addons : [];
  if (!Array.isArray(offered)) return chosen;
  const byId = new Map(productAddonOptions({ addons: offered }).map((option) => [option.id, option]));
  return chosen
    .filter((addon) => byId.has(Number(addon.id)))
    .map((addon) => ({ ...toCartAddon(byId.get(Number(addon.id)), addon.input_value) }));
};
