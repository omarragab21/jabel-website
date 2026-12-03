// المدونة. TRIAL: the posts come from the public site settings, key "blog_posts" (written by the dashboard), so the
// blog works on the current backend. When GET /v1/website/blogs and /v1/website/blogs/{slug} exist
// (docs/blog-api.md), only this file changes: the pages keep the same post shape.
import settingsService from './settingsService';
import { API_UPDATED_EVENT } from './apiClient';
import { settingsToObject } from '../utils/siteSettings';
import { publishedPosts } from '../domain/blog/blogPost';

const fromSettings = (settings) => publishedPosts(settingsToObject(settings).blog_posts);

/** Published posts, newest first. */
export const loadBlogPosts = async () => fromSettings(await settingsService.getSettings());

/** One published post by its address, or null. */
export const loadBlogPost = async (slug) => (await loadBlogPosts()).find((post) => post.slug === slug) || null;

/** The posts from fresh cached settings (renders at once), or null. */
export const peekBlogPosts = () => {
  const cached = settingsService.peekSettings();
  return cached ? fromSettings(cached) : null;
};

/**
 * Calls `reload` when a background refresh brings new settings (a post was just published, edited or removed), like
 * the other pages do (API_UPDATED_EVENT). Returns the function that stops listening.
 */
export const onBlogUpdated = (reload) => {
  const handler = (event) => { if (event?.detail?.endpoint === '/v1/website/settings') reload(); };
  window.addEventListener(API_UPDATED_EVENT, handler);
  return () => window.removeEventListener(API_UPDATED_EVENT, handler);
};
