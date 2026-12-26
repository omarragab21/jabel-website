// The careers page (dashboard: Settings > Careers, keys careers_*): a title, a text, a picture and the email CVs go to.
// It is part of the site only once it was written in the dashboard, and never while it is switched off there.
const text = (value) => (value === undefined || value === null ? '' : String(value).trim());

export const careersPage = (settings, lang = 'ar') => {
  const pick = (key) => {
    const own = text(settings?.[`${key}_${lang === 'en' ? 'en' : 'ar'}`]);
    return own || text(settings?.[`${key}_ar`]) || text(settings?.[`${key}_en`]);
  };
  const title = pick('careers_title');
  const email = text(settings?.careers_email);
  const active = !['0', 'false'].includes(text(settings?.careers_is_active) || '1');
  return {
    shown: active && Boolean(title && email),
    title,
    paragraphs: pick('careers_description').split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
    image: text(settings?.careers_image),
    email,
  };
};
