// The shop's contact details, read in ONE place. Every theme, page, invoice and search-engine block shows contact
// details through these functions, so the order, the second number / address and the «hidden» switch of the dashboard
// (Settings > Contact) work the same everywhere.

const text = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');

/** Dashboard key that lists the optional fields the admin switched off, comma separated. */
export const HIDDEN_FIELDS_KEY = 'hidden_settings';

const both = (name) => [`${name}_ar`, `${name}_en`];

/** Each field that can be switched off, with every setting key it is stored under. The same list is in the dashboard (domain/settingsRules.js) and the app (core/appearance/hidden_settings.dart). */
export const HIDEABLE_FIELDS = Object.freeze({
  support_phone_secondary: ['support_phone_secondary'],
  support_email: ['support_email'],
  site_description: ['site_description', ...both('site_description')],
  working_hours: both('working_hours'),
  friday_hours: both('friday_hours'),
  whatsapp: ['whatsapp', 'whatsapp_url'],
  facebook: ['facebook'],
  instagram: ['instagram'],
  x_twitter: ['x_twitter', 'twitter', 'x_link'],
  linkedin: ['linkedin'],
  youtube: ['youtube'],
  snapchat: ['snapchat'],
  tiktok: ['tiktok'],
});

/** The settings without the fields the admin hid: a hidden field reads exactly like an empty one, so nothing is drawn for it and no gap is left. */
export const withoutHidden = (source) => {
  const hidden = text(source?.[HIDDEN_FIELDS_KEY]).split(',').map((name) => name.trim()).filter((name) => Object.hasOwn(HIDEABLE_FIELDS, name));
  if (!hidden.length) return source;
  const visible = { ...source };
  for (const key of hidden.flatMap((name) => HIDEABLE_FIELDS[name])) if (key in visible) visible[key] = '';
  return visible;
};

const unique = (values, same = (value) => value.toLowerCase()) => {
  const seen = new Set();
  return values.filter((value) => value && !seen.has(same(value)) && seen.add(same(value)));
};

/** Phone numbers in order: the main one, then the second one when there is one. */
export const contactPhones = (settings) => unique([
  text(settings?.support_phone) || text(settings?.site_contact_phone) || text(settings?.phone_number),
  text(settings?.support_phone_secondary),
], (value) => value.replace(/\D/g, ''));

/** Email addresses in order: the main one, then the second one when there is one. */
export const contactEmails = (settings) => unique(
  [settings?.email, settings?.support_email].flatMap((value) => text(value).split(/[\s,;،]+/)).filter((value) => value.includes('@')),
);
