// المدونة on the website: reading the posts the dashboard writes (see dashboard/src/domain/blog/blogPost.js for the
// stored shape and docs/blog-api.md for the API contract). The body is an HTML string per language.

const str = (value) => (typeof value === 'string' ? value : '');

const asObject = (value) => {
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return {}; }
  }
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
};

/** A picture address the page may load: http(s) or a path on this site; anything else is ''. */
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

export const normalizePost = (raw) => {
  const post = asObject(raw);
  return {
    id: post.id === undefined || post.id === null ? '' : String(post.id),
    slug: str(post.slug).trim(),
    status: post.status === 'draft' ? 'draft' : 'published',
    published_at: /^\d{4}-\d{2}-\d{2}/.test(str(post.published_at)) ? post.published_at.slice(0, 10) : '',
    cover_image: safeImageUrl(post.cover_image || post.cover_image_url),
    title_ar: str(post.title_ar).trim(),
    title_en: str(post.title_en).trim(),
    excerpt_ar: str(post.excerpt_ar).trim(),
    excerpt_en: str(post.excerpt_en).trim(),
    content_ar: str(post.content_ar),
    content_en: str(post.content_en),
  };
};

/** Published posts out of the "blog_posts" setting, newest first. Drafts and posts dated in the future are left out. */
export const publishedPosts = (value, today = new Date().toISOString().slice(0, 10)) => {
  const data = asObject(value);
  return (Array.isArray(data.posts) ? data.posts : [])
    .map(normalizePost)
    .filter((post) => post.id && post.slug && post.status === 'published' && (!post.published_at || post.published_at <= today))
    .sort((a, b) => b.published_at.localeCompare(a.published_at));
};

/**
 * One post in the reader's language. An English reader of a post with no English body gets the Arabic body, marked
 * `fallback` so the page can say so and set dir="rtl" on it.
 */
export const localizePost = (post, lang = 'ar') => {
  const en = lang === 'en';
  const content = en ? post.content_en || post.content_ar : post.content_ar || post.content_en;
  const contentLang = en && post.content_en ? 'en' : (!en && !post.content_ar && post.content_en ? 'en' : 'ar');
  return {
    ...post,
    title: (en ? post.title_en : post.title_ar) || post.title_ar || post.title_en,
    excerpt: (en ? post.excerpt_en : post.excerpt_ar) || post.excerpt_ar || post.excerpt_en,
    content,
    contentLang,
    fallback: contentLang !== (en ? 'en' : 'ar'),
    minutes: readingMinutes(content),
  };
};

/** "2026-12-02" -> "2 ديسمبر 2026" / "2 December 2026". */
export const formatPostDate = (day, lang = 'ar') => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str(day))) return '';
  const date = new Date(`${day}T12:00:00Z`);
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
};
