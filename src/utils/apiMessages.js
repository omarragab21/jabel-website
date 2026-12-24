// The backend answers some errors with a fixed English sentence. In an Arabic
// page the customer should read Arabic: known sentences are translated here,
// English pages (and any sentence not listed) keep the text as it came.
// `ar` is a string, or a function that gets the regex match (for sentences with numbers in them).
const KNOWN_MESSAGES = [
  { match: /already submitted a review/i, ar: 'لقد قمت بإضافة تقييم لهذا المنتج مسبقاً.' },
  { match: /only paid orders are eligible for return/i, ar: 'يجب أن يكون الطلب مدفوعًا حتى تتمكن من إرجاعه.' },
  { match: /only delivered orders are eligible for return/i, ar: 'يمكن طلب الإرجاع للطلبات المستلمة فقط.' },
  { match: /cannot return (\d+) of product\.? only (\d+) remaining/i, ar: (m) => `لا يمكن إرجاع ${m[1]} قطعة، المتبقي للإرجاع من هذا المنتج ${m[2]} فقط.` },
  { match: /selected item does not belong to this order/i, ar: 'المنتج المختار لا يتبع هذا الطلب.' },
  { match: /unauthorized access to this order/i, ar: 'لا يمكنك الوصول إلى هذا الطلب.' },
  { match: /reason field is required/i, ar: 'يرجى كتابة سبب الإرجاع.' },
  { match: /items field is required/i, ar: 'يرجى اختيار منتج واحد على الأقل من الطلب.' },
  { match: /items\.\d+\.condition is invalid/i, ar: 'حالة المنتج المختارة غير صحيحة.' },
  { match: /items\.\d+\.quantity field must be at least/i, ar: 'الكمية يجب أن تكون 1 على الأقل.' },
  { match: /unauthenticated/i, ar: 'يرجى تسجيل الدخول أولاً.' },
  { match: /email has already been taken/i, ar: 'هذا البريد الإلكتروني مسجّل مسبقاً.' },
  { match: /no query results for model/i, ar: 'العنصر المطلوب غير موجود.' },
];

const translateOne = (message) => {
  for (const { match, ar } of KNOWN_MESSAGES) {
    const found = message.match(match);
    if (found) return typeof ar === 'function' ? ar(found) : ar;
  }
  return null;
};

/**
 * @param {string} message the text the API sent
 * @param {'ar'|'en'} lang the page language
 * @returns {string} Arabic for a known sentence on an Arabic page, else `message`
 */
export const localizeApiMessage = (message, lang) => {
  if (lang !== 'ar' || typeof message !== 'string') return message;
  return translateOne(message) ?? message;
};

/**
 * The text to show for a failed request: the first validation error (or the main message), in Arabic when known.
 * @param {*} error the axios error
 * @param {'ar'|'en'} lang the page language
 * @returns {string} '' when the response carries no text
 */
export const apiErrorText = (error, lang) => {
  const data = error?.response?.data;
  const fields = data?.errors && typeof data.errors === 'object' ? Object.values(data.errors).flat().filter((v) => typeof v === 'string') : [];
  const candidates = [...fields, data?.message].filter((v) => typeof v === 'string' && v.trim());
  if (lang === 'ar') {
    for (const text of candidates) {
      const known = translateOne(text);
      if (known) return known;
    }
  }
  // An English sentence nobody translated is not shown on an Arabic page: the caller's Arabic text is.
  if (lang === 'ar') return candidates.find((text) => /[\u0600-\u06FF]/.test(text)) || '';
  return candidates[0] || '';
};

/** A message from the API in the page's language, or `fallback` when the page is Arabic and it is not. */
export const readableMessage = (message, lang, fallback) => {
  const text = localizeApiMessage(message, lang);
  if (typeof text !== 'string' || !text.trim()) return fallback;
  return lang === 'ar' && !/[\u0600-\u06FF]/.test(text) ? fallback : text;
};
