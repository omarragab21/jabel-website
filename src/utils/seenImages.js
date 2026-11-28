// Pictures this browser has already loaded (kept across reloads). A card whose picture was loaded before shows it
// straight away, with no loading shimmer: the picture itself comes from the cache (see public/sw.js). Only a
// picture never seen before shimmers while it downloads.
const KEY = 'jb:seen-images:v1';
const MAX = 600;

let seen = null;

const storage = () => {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
};

const load = () => {
  if (seen) return seen;
  seen = new Set();
  try {
    const list = JSON.parse(storage()?.getItem(KEY) || '[]');
    if (Array.isArray(list)) list.filter((item) => typeof item === 'string' && item).slice(-MAX).forEach((item) => seen.add(item));
  } catch { /* a corrupt list starts again empty */ }
  return seen;
};

let saveTimer = null;
const save = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { storage()?.setItem(KEY, JSON.stringify([...load()].slice(-MAX))); } catch { /* storage full or blocked: memory still works */ }
  }, 200);
};

const keyOf = (src) => String(src ?? '').trim();

/** True when this picture was already loaded in this browser. */
export const wasImageSeen = (src) => {
  const key = keyOf(src);
  return Boolean(key) && load().has(key);
};

/** Remembers a picture that finished loading (newest last; the oldest are forgotten past MAX). */
export const markImageSeen = (src) => {
  const key = keyOf(src);
  if (!key || key.startsWith('data:') || key.startsWith('blob:')) return;
  const set = load();
  if (set.has(key)) set.delete(key);
  set.add(key);
  while (set.size > MAX) set.delete(set.values().next().value);
  save();
};

/** For tests: forget the in-memory copy so the next call reads storage again. */
export const resetSeenImagesMemory = () => { seen = null; clearTimeout(saveTimer); };
export const SEEN_IMAGES_KEY = KEY;
export const SEEN_IMAGES_MAX = MAX;
