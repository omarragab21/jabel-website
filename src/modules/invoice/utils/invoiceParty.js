// Seller address from the dashboard settings (never a hard-coded one).
export const pickCompanyAddress = (getSetting, lang) => {
  const value = lang === 'ar'
    ? getSetting('address_ar') || getSetting('address')
    : getSetting('address_en') || getSetting('address');
  return value ? String(value) : '';
};

// Old orders carry a trailing country code from the former Saudi default (", SA"); it is not part of the address.
export const cleanAddress = (value) => String(value || '').replace(/[\s,،]+SA\s*$/i, '').trim();
