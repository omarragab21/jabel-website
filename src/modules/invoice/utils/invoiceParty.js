// Seller address from the dashboard settings (never a hard-coded one).
export const pickCompanyAddress = (getSetting, lang) => {
  const value = lang === 'ar'
    ? getSetting('address_ar') || getSetting('address')
    : getSetting('address_en') || getSetting('address');
  return value ? String(value) : '';
};

// Old orders carry a trailing country code from the former Saudi default (", SA"); it is not part of the address.
export const cleanAddress = (value) => String(value || '').replace(/[\s,،]+SA\s*$/i, '').trim();

// The invoice shows the same logo as the site header (the dashboard's `logo` setting); the bundled Jabel logo is only the fallback.
export const pickInvoiceLogo = (getSetting, fallback = '/brand/jabel-logo.png', apiBase = '') => {
  const raw = [...String(getSetting('logo') || '')].filter((char) => char.charCodeAt(0) > 31 && char.charCodeAt(0) !== 127).join('').trim();
  const lower = raw.toLowerCase();
  if (!raw || /^(javascript|data|vbscript|file|blob):/i.test(raw.replace(/\s+/g, ''))) return fallback;
  if (['iris', 't3jcwn2n2rvkxvcva', 'dobvpg934hatbpm5', 'yugdc4mk4vmsf6el'].some((token) => lower.includes(token))) return fallback;
  if (/^https?:\/\//i.test(raw) || /^\/(?![/\\])/.test(raw)) return raw;
  if (raw.startsWith('//') || raw.startsWith('/\\')) return fallback;
  return `${String(apiBase).replace(/\/api\/?$/, '')}/storage/${raw.replace(/^[\\/]+/, '')}`;
};
