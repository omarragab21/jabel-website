// المدونة: the public blog endpoints. The API localises them from Accept-Language and the cache is keyed by language.
import { getCached, parseCollectionResponse, parseDataResponse, API_UPDATED_EVENT } from './apiClient';
import { normalizeCategory, normalizePost } from '../domain/blog/blogPost';

const POSTS = '/v1/website/blog-posts';
const CATEGORIES = '/v1/website/blog-categories';
export const BLOG_PAGE_SIZE = 9;

/** One page of published posts, newest first: { posts, page, lastPage, total }. */
export const loadBlogPosts = async ({ page = 1, categoryId = '', perPage = BLOG_PAGE_SIZE } = {}) => {
  const params = { page, per_page: perPage, ...(categoryId ? { blog_category_id: categoryId } : {}) };
  const result = parseCollectionResponse(await getCached(POSTS, params));
  return { posts: result.items.map(normalizePost), page: result.current_page, lastPage: result.last_page, total: result.total };
};

/** One published post by its address (or id), or null when the API does not have it. */
export const loadBlogPost = async (slug) => {
  try {
    const post = parseDataResponse(await getCached(`${POSTS}/${encodeURIComponent(slug)}`, {}));
    return post?.id === undefined ? null : normalizePost(post);
  } catch (error) {
    if (error?.response?.status === 404 || error?.status === 404) return null;
    throw error;
  }
};

export const loadBlogCategories = async () => parseCollectionResponse(await getCached(CATEGORIES, {}))
  .items.map(normalizeCategory).filter(Boolean);

/** Calls `reload` when a background refresh brings a newer blog answer. Returns the function that stops listening. */
export const onBlogUpdated = (reload) => {
  const handler = (event) => { if (String(event?.detail?.endpoint || '').startsWith('/v1/website/blog-')) reload(); };
  window.addEventListener(API_UPDATED_EVENT, handler);
  return () => window.removeEventListener(API_UPDATED_EVENT, handler);
};
