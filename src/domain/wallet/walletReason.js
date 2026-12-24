import { isolateLtr } from '../../utils/price.js';

// The server describes the wallet movements of a return in English only. On the Arabic site they are written in Arabic,
// with the return number as it is.
const RETURN_REASONS = [
  { match: /^released pending refund for rejected return\s+(#\S+?)\.?$/i, ar: (number) => `إلغاء مبلغ الاسترداد المعلّق لرفض المرتجع ${number}` },
  { match: /^pending refund for return\s+(#\S+?)\.?$/i, ar: (number) => `مبلغ استرداد معلّق للمرتجع ${number}` },
  { match: /^settled refund for return\s+(#\S+?)\.?$/i, ar: (number) => `تمت إضافة مبلغ استرداد المرتجع ${number}` },
];

/** The reason of a wallet movement in the language of the site; a text that is not known is shown as the server wrote it. */
export const walletReasonText = (reason, lang) => {
  const text = String(reason ?? '').trim();
  if (lang !== 'ar') return text;
  for (const { match, ar } of RETURN_REASONS) {
    const found = text.match(match);
    // Isolated, or the "#" jumps to the other end of the number inside Arabic text.
    if (found) return ar(isolateLtr(found[1]));
  }
  return text;
};
