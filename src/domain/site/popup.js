// The window shown when a visitor arrives, set in the dashboard (Settings > Entry popup, key `site_popup`).
// Same rules as dashboard/src/domain/popup.js.

const str = (value) => (typeof value === 'string' ? value.trim() : '');
// A page of this site, or a full web, mail or phone address; anything else (javascript:…) is dropped.
const SAFE_LINK = /^(\/(?![/\\])|https?:\/\/|mailto:|tel:)/i;

const hash = (text) => {
  let value = 5381;
  for (let i = 0; i < text.length; i++) value = ((value << 5) + value + text.charCodeAt(i)) | 0;
  return (value >>> 0).toString(36);
};

/** The popup in one language; null when it is off or has nothing to show in that language. */
export const toPopup = (saved, lang = 'ar') => {
  let raw = saved;
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch { return null; }
  }
  if (!raw || typeof raw !== 'object' || !(raw.is_active === true || raw.is_active === 1 || raw.is_active === '1')) return null;
  const image = str(raw.image);
  const title = str(raw[`title_${lang}`]);
  const text = str(raw[`text_${lang}`]);
  if (!image && !title && !text) return null;
  return {
    image: SAFE_LINK.test(image) ? image : '',
    title,
    text,
    buttons: (Array.isArray(raw.buttons) ? raw.buttons : []).slice(0, 2)
      .map((button) => ({ label: str(button?.[`label_${lang}`]), link: str(button?.link) }))
      .filter((button) => button.label && SAFE_LINK.test(button.link)),
    frequency: raw.frequency === 'day' || raw.frequency === 'always' ? raw.frequency : 'session',
    // Changes with the content (not with the language), so an edited popup is shown again.
    version: hash(JSON.stringify(raw)),
  };
};
