/** "منتج واحد", "منتجان", "5 منتجات", "11 منتجًا" / "1 Product", "5 Products". */
export const productCountText = (count, lang = 'ar') => {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (lang === 'en') return `${n} ${n === 1 ? 'Product' : 'Products'}`;
  if (n === 1) return 'منتج واحد';
  if (n === 2) return 'منتجان';
  const tail = n % 100;
  if (tail >= 3 && tail <= 10) return `${n} منتجات`;
  if (tail >= 11) return `${n} منتجًا`;
  return `${n} منتج`;
};
