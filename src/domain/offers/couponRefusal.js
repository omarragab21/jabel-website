import { refusedForOffers } from './couponCombine.js';

// Why the server refused a discount code (POST discounts/apply or orders/calculate answering 422
// { message, errors: { code | subtotal: [...] } }). The server writes the reason in the request's
// language, so the Arabic and the English wordings are both read.
// Returns { reason: 'noCombine' | 'minimum' | 'used' | 'expired' | 'invalid', amount? }.
const AMOUNT = /([0-9][0-9,]*(?:\.[0-9]+)?)/;
const MINIMUM = /minimum|الحد الأدنى/i;
// "You have already reached ..." / "لقد وصلت إلى الحد الأقصى ..." speak to the customer, not about the code.
const USED_BY_CUSTOMER = /you have already|already used|لقد وصلت|سبق (لك|أن)|استخدمت هذا/i;
const NOT_VALID_NOW = /expired|no longer|not started|inactive|usage limit|reached|منتهي|غير مفعل|لم يبدأ|انتهت|انتهى|الحد الأقصى|تجاوز|استنفد/i;

export const couponRefusalReason = (body = {}) => {
  const errors = body?.errors || {};
  const everything = [body?.message, ...Object.values(errors).flat()].filter(Boolean).map(String).join(' ');
  if (refusedForOffers(everything)) return { reason: 'noCombine' };

  const text = String(errors.code?.[0] || errors.subtotal?.[0] || body?.message || '');
  if (errors.subtotal || MINIMUM.test(text)) {
    // The amount can carry thousands separators ("5,000.00").
    const amount = text.match(AMOUNT);
    return amount ? { reason: 'minimum', amount: Number(amount[1].replace(/,/g, '')) } : { reason: 'invalid' };
  }
  // A limit on this customer is checked before the code's own limits and dates.
  if (USED_BY_CUSTOMER.test(text)) return { reason: 'used' };
  if (NOT_VALID_NOW.test(text)) return { reason: 'expired' };
  return { reason: 'invalid' };
};
