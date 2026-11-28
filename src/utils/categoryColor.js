// The colour the dashboard stores on a category (`color`, "#rrggbb"). The category page uses it for its banner.

const HEX = /^#([0-9a-f]{6})$/i;

/** "#rrggbb" (case-insensitive) -> lower-case hex, anything else -> ''. */
export const validCategoryColor = (value) => {
  const text = String(value ?? '').trim();
  return HEX.test(text) ? text.toLowerCase() : '';
};

/** Readable text colour on that background: whichever of white / dark text has the higher WCAG contrast ratio. */
const DARK_TEXT = '#111827';

/** WCAG relative luminance of a valid "#rrggbb". */
const luminanceOf = (color) => {
  const channel = (index) => {
    const value = parseInt(color.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
};
const DARK_LUMINANCE = luminanceOf(DARK_TEXT);

export const textColorOn = (hex) => {
  const color = validCategoryColor(hex);
  if (!color) return '';
  const luminance = luminanceOf(color);
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  const contrastWithDark = (luminance + 0.05) / (DARK_LUMINANCE + 0.05);
  return contrastWithDark >= contrastWithWhite ? DARK_TEXT : '#ffffff';
};

/** The category's own colour, else its parent's (a sub-category without a colour takes the main category's). */
export const categoryColorOf = (category, categories = []) => {
  const own = validCategoryColor(category?.color);
  if (own) return own;
  const parent = categories.find((item) => String(item.id) === String(category?.parent_id));
  return validCategoryColor(parent?.color);
};

/** Inline CSS variables for the banner, or {} when the category has no usable colour. */
export const categoryBannerStyle = (category, categories = []) => {
  const color = categoryColorOf(category, categories);
  return color ? { '--category-color': color, '--category-on-color': textColorOn(color) } : {};
};

const CHILD_KEYS = ['children', 'subcategories', 'sub_categories'];

/**
 * Every category of a list as one flat list, sub-categories included wherever the API nests them
 * (children / subcategories / sub_categories). A nested one without a parent_id gets its parent's id.
 */
export const flattenCategories = (list = []) => {
  const out = [];
  const seen = new Set();
  const walk = (items, parentId) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (!item || typeof item !== 'object' || item.id === undefined || item.id === null) continue;
      const key = String(item.id);
      if (seen.has(key)) continue;
      seen.add(key);
      const hasParent = item.parent_id !== undefined && item.parent_id !== null && item.parent_id !== '';
      out.push(hasParent || parentId === null ? item : { ...item, parent_id: parentId });
      for (const childKey of CHILD_KEYS) walk(item[childKey], item.id);
    }
  };
  walk(list, null);
  return out;
};

/**
 * The style of the category page header (the band behind the breadcrumb and title) for the category
 * whose id is in the address: its colour as CSS variables, or {} for «all products», an unknown
 * category, or a category (and main category) without a colour. The id may be a number or a string.
 */
export const categoryHeroStyle = (categoryId, categories = []) => {
  if (categoryId === undefined || categoryId === null || categoryId === '') return {};
  const flat = flattenCategories(categories);
  const category = flat.find((item) => String(item.id) === String(categoryId));
  return category ? categoryBannerStyle(category, flat) : {};
};
