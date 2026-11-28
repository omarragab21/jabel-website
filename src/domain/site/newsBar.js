// The news bar under the header: items saved in Settings > News bar (key `news_bar_items`).
// Each item: { text_ar, text_en, is_active }. Nothing saved (or an empty list) = no bar.
export const NEWS_BAR_KEY = 'news_bar_items';

// No built-in news: until the settings API has a list, the website shows no news bar.
export const DEFAULT_NEWS_ITEMS = [];

const parse = (value) => {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return null; }
};

/** The texts to show in `lang` ('ar' | 'en'); an item missing that language falls back to the other one. */
export const newsBarTexts = (saved, lang) => {
  const list = parse(saved);
  const items = Array.isArray(list) ? list : DEFAULT_NEWS_ITEMS;
  const [first, second] = lang === 'ar' ? ['text_ar', 'text_en'] : ['text_en', 'text_ar'];
  return items
    .filter((item) => item && item.is_active !== false && item.is_active !== 0 && item.is_active !== '0')
    .map((item) => String(item[first] || item[second] || '').trim())
    .filter(Boolean);
};

// ---- News bar lines from the API (/v1/website/new-paper-lines). They replace the settings list once any exist.
const text = (value) => (value === null || value === undefined ? '' : String(value).trim());
const translationOf = (line, lang) => {
  const translations = line?.translations;
  if (Array.isArray(translations)) return translations.find((row) => row?.locale === lang)?.description;
  return translations && typeof translations === 'object' ? translations[lang]?.description : undefined;
};
const lineText = (line, lang) => {
  const other = lang === 'ar' ? 'en' : 'ar';
  return text(line?.[`description_${lang}`]) || text(translationOf(line, lang)) || text(line?.description)
    || text(line?.[`description_${other}`]) || text(translationOf(line, other));
};
// Only site paths and http(s) links are followed; anything else shows as plain text.
const safeLink = (value) => {
  const link = text(value);
  if (/^\/(?!\/)/.test(link)) return link;
  return /^https?:\/\/[^\s]+$/i.test(link) ? link : '';
};

/**
 * The items of the bar as { text, link }: the API lines when there are any (active ones, in their order),
 * otherwise the old settings list. `link` is '' when the line has none (or an unsafe one).
 */
export const newsBarItems = (apiLines, saved, lang) => {
  const active = (Array.isArray(apiLines) ? apiLines : [])
    .filter((line) => line && line.is_active !== false && line.is_active !== 0 && line.is_active !== '0')
    .map((line) => ({ text: lineText(line, lang), link: safeLink(line.link) }))
    .filter((item) => item.text);
  if (active.length) return active;
  return newsBarTexts(saved, lang).map((value) => ({ text: value, link: '' }));
};
