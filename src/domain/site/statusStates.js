// The text of the website's error / edge-case screens (designs in other_desgin_cases/), in Arabic and English.
// The screens are components/StatusResultCard.vue (payment / order failure) and components/LoadErrorState.vue
// (a page whose data could not be loaded).

export const STATUS_TEXT = {
  paymentFailed: {
    ar: {
      title: 'تعذر إتمام عملية الدفع',
      desc: 'لم تتم عملية الدفع. يرجى التحقق من بيانات البطاقة والمحاولة مرة أخرى.',
      codeLabel: 'رمز الخطأ',
      noCharge: 'لم يتم خصم أي مبلغ من حسابك',
      cartKept: 'سلة مشترياتك ما زالت محفوظة كما هي',
      retry: 'المحاولة مرة أخرى',
      back: 'العودة إلى طريقة الدفع',
    },
    en: {
      title: 'Payment could not be completed',
      desc: 'The payment did not go through. Please check your card details and try again.',
      codeLabel: 'Error code',
      noCharge: 'No amount was charged to your account',
      cartKept: 'Your cart is still saved as it was',
      retry: 'Try again',
      back: 'Back to payment method',
    },
  },
  orderFailed: {
    ar: {
      title: 'تعذّر إتمام الطلب',
      desc: 'حدث خطأ أثناء معالجة طلبك. لم يتم تأكيد الطلب. يرجى المحاولة مرة أخرى.',
      metaTitle: 'المنتجات محفوظة في سلة التسوق',
      metaSub: 'يمكنك المحاولة مرة أخرى في أي وقت',
      retry: 'المحاولة مرة أخرى',
      back: 'العودة إلى سلة التسوق',
    },
    en: {
      title: 'The order could not be completed',
      desc: 'Something went wrong while processing your order. It was not confirmed. Please try again.',
      metaTitle: 'Your products are saved in the cart',
      metaSub: 'You can try again at any time',
      retry: 'Try again',
      back: 'Back to cart',
    },
  },
  loadError: {
    ar: {
      title: 'حدث خطأ أثناء تحميل البيانات',
      desc: 'تعذّر الاتصال بالخادم. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.',
      retry: 'إعادة المحاولة',
    },
    en: {
      title: 'Something went wrong while loading',
      desc: 'We could not reach the server. Please check your internet connection and try again.',
      retry: 'Try again',
    },
  },
};

/** The text of one screen in the visitor's language (Arabic unless the language is English). */
export const statusText = (key, lang = 'ar') => STATUS_TEXT[key]?.[lang === 'en' ? 'en' : 'ar'] || STATUS_TEXT[key]?.ar || {};

const CODE = /^[A-Z0-9][A-Z0-9_-]{1,31}$/i;

/**
 * The error code the payment gateway sent back (?code=, ?error_code=, or ?error= when it is a code such as PAY-4032),
 * upper case, or '' when there is none. Anything that is not a short code is never shown as a code.
 */
export const paymentErrorCode = (query = {}) => {
  for (const key of ['code', 'error_code', 'error']) {
    const raw = Array.isArray(query[key]) ? query[key][0] : query[key];
    const value = String(raw ?? '').trim();
    if (CODE.test(value)) return value.toUpperCase();
  }
  return '';
};

/** True when a request failed because the server could not be reached or broke (not a 4xx answer such as 404). */
export const isLoadFailure = (error) => {
  const status = Number(error?.response?.status);
  if (!status) return true; // no answer at all: offline, timeout, CORS, DNS
  return status >= 500 || status === 408 || status === 429;
};
