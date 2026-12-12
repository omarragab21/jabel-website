// المدونة on the website: GET /v1/website/blog-posts, /blog-posts/{id or slug} and /blog-categories. The API sends the
// texts in the visitor's language (Accept-Language). A post has an HTML body (`formatted_body`) and, on its own page,
// content blocks shown after it.

const str = (value) => (typeof value === 'string' ? value : '');

/** A picture or link address the page may load: http(s) or a path on this site; anything else is ''. */
export const safeImageUrl = (value) => {
  const url = str(value).trim();
  return /^(https?:\/\/|\/(?![/\\]))/i.test(url) ? url : '';
};

/** The visible text of an HTML string. */
export const htmlText = (html) => str(html)
  .replace(/<br\s*\/?>|<\/(p|h[1-6]|li|blockquote|figcaption|div)>/gi, ' ')
  .replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')
  .trim();

export const readingMinutes = (html) => Math.max(1, Math.round(htmlText(html).split(' ').filter(Boolean).length / 200));

const escapeHtml = (value) => str(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A block's text may already be HTML (formatted text) or plain.
const asHtml = (value) => {
  const text = str(value).trim();
  if (!text) return '';
  return /<[a-z][\s\S]*>/i.test(text) ? text : `<p>${escapeHtml(text)}</p>`;
};
const list = (value) => (Array.isArray(value) ? value : []).map(str).filter(Boolean);
const figure = (url, alt, caption) => (safeImageUrl(url)
  ? `<figure><img src="${escapeHtml(safeImageUrl(url))}" alt="${escapeHtml(alt)}">${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}</figure>`
  : '');
const link = (url, text) => {
  const href = safeImageUrl(url);
  return href ? `<p><a href="${escapeHtml(href)}">${escapeHtml(text || href)}</a></p>` : '';
};
const heading = (text) => (str(text).trim() ? `<h3>${escapeHtml(text)}</h3>` : '');

const BLOCKS = {
  heading: (b) => {
    const level = ['h2', 'h3', 'h4'].includes(b.settings?.heading_level) ? b.settings.heading_level : 'h2';
    const text = str(b.title) || htmlText(b.content);
    return text ? `<${level}>${escapeHtml(text)}</${level}>` : '';
  },
  paragraph: (b) => heading(b.title) + asHtml(b.content),
  formatted_text: (b) => heading(b.title) + asHtml(b.content),
  image: (b) => figure(b.media_url, b.alt_text, b.caption),
  gallery: (b) => (Array.isArray(b.settings?.gallery_urls) ? b.settings.gallery_urls : [])
    .map((url) => figure(url, b.alt_text, '')).join(''),
  backlink: (b) => link(b.settings?.url, b.link_text || b.title),
  quote: (b) => {
    const body = asHtml(b.content);
    return body ? `<blockquote>${body}${b.caption ? `<p><em>${escapeHtml(b.caption)}</em></p>` : ''}</blockquote>` : '';
  },
  list: (b) => {
    const items = list(b.list_items);
    return items.length ? `${heading(b.title)}<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '';
  },
  callout: (b) => {
    const body = (b.title ? `<p><strong>${escapeHtml(b.title)}</strong></p>` : '') + asHtml(b.content);
    return body ? `<blockquote>${body}</blockquote>` : '';
  },
  video: (b) => link(b.media_url || b.settings?.url, b.title || b.caption),
  product_card: (b) => (b.settings?.linked_product_id
    ? link(`/product/${encodeURIComponent(b.settings.linked_product_id)}`, b.link_text || b.title)
    : ''),
  divider: () => '<hr>',
};

/** The blocks as HTML, in their order. The page still cleans the result before rendering it. */
export const blocksToHtml = (blocks) => (Array.isArray(blocks) ? [...blocks] : [])
  .sort((a, b) => (Number(a?.sort_order) || 0) - (Number(b?.sort_order) || 0))
  .map((block) => (block && BLOCKS[block.type] ? BLOCKS[block.type](block) : ''))
  .join('');

export const normalizeCategory = (raw) => (raw && raw.id !== undefined
  ? { id: raw.id, name: str(raw.name), slug: str(raw.slug), posts_count: Number(raw.posts_count) || 0 }
  : null);

export const normalizePost = (raw = {}) => {
  const content = str(raw.formatted_body) + blocksToHtml(raw.blocks);
  return {
    id: raw.id,
    // The address of the post; the API also finds a post by its id.
    slug: str(raw.slug).trim() || String(raw.id ?? ''),
    title: str(raw.title).trim(),
    excerpt: str(raw.excerpt).trim(),
    content,
    cover_image: safeImageUrl(raw.featured_image_url),
    cover_alt: str(raw.featured_image_alt),
    published_at: /^\d{4}-\d{2}-\d{2}/.test(str(raw.published_at)) ? raw.published_at.slice(0, 10) : '',
    minutes: Number(raw.reading_time_minutes) || readingMinutes(content),
    category: normalizeCategory(raw.category),
    is_featured: Boolean(raw.is_featured),
    meta_title: str(raw.seo?.meta_title),
    meta_description: str(raw.seo?.meta_description),
  };
};

/** "2026-12-02" -> "2 ديسمبر 2026" / "2 December 2026". */
export const formatPostDate = (day, lang = 'ar') => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str(day))) return '';
  const date = new Date(`${day}T12:00:00Z`);
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
};
