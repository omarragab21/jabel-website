// The colour the dashboard stores on a category (`color`, "#rrggbb"). The category page uses it for its banner.

const HEX = /^#([0-9a-f]{6})$/i;

/** "#rrggbb" (case-insensitive) -> lower-case hex, anything else -> ''. */
export const validCategoryColor = (value) => {
  const text = String(value ?? '').trim();
  return HEX.test(text) ? text.toLowerCase() : '';
};

/** Readable text colour on that background: whichever of white / dark text has the higher WCAG contrast ratio. */
export const textColorOn = (hex) => {
  const color = validCategoryColor(hex);
  if (!color) return '';
  const channel = (index) => {
    const value = parseInt(color.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
  const DARK_LUMINANCE = 0.0099; // #111827
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  const contrastWithDark = (luminance + 0.05) / (DARK_LUMINANCE + 0.05);
  return contrastWithDark >= contrastWithWhite ? '#111827' : '#ffffff';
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
