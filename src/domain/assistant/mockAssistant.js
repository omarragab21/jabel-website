// «جبل - مساعد ذكي»: a TEMPORARY, rule-based stand-in for the smart assistant (no AI, no network).
// It recognises a few common questions in Arabic or English and answers with links to the right page of the
// site; anything else is treated as a product search. It never gives medical advice: health questions are
// sent to a pharmacist. Replace replyTo() with the real assistant API when it exists; the widget stays the same.

export const ASSISTANT_IS_MOCK = true;

// Arabic letters only (Arabic punctuation such as «؟» and digits do not decide the language).
const ARABIC = /[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/;
const LATIN = /[A-Za-z]/;

/** The language to answer in: Arabic letters → ar, Latin letters → en, otherwise the site language. */
export const detectLang = (text, fallback = 'ar') => {
  const value = String(text ?? '');
  if (ARABIC.test(value)) return 'ar';
  if (LATIN.test(value)) return 'en';
  return fallback === 'en' ? 'en' : 'ar';
};

/** Lower-case, no Arabic diacritics/tatweel, one form of alef / ya / ta marbuta, single spaces. */
export const normalize = (text) => String(text ?? '')
  .toLowerCase()
  .replace(/[ً-ٰٟـ]/g, '')
  .replace(/[إأآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/ؤ/g, 'و')
  .replace(/ئ/g, 'ي')
  .replace(/[؟?!.,،؛;:"'()[\]{}«»]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

// Keywords are written already normalised. An Arabic keyword matches a whole word, with a leading article or
// letter (ال، و، ب، ل، ف، ك…) and, for words of four letters or more, a short ending (التوصيل، توصيلكم).
// English keywords match whole words. The order matters: the first intent that matches wins.
const INTENTS = [
  { id: 'health', ar: ['صداع', 'وجع', 'اوجاع', 'حراره', 'سخونه', 'سعال', 'كحه', 'رشح', 'زكام', 'انفلونزا', 'اسهال', 'امساك', 'حساسيه', 'ضغط الدم', 'سكري', 'حامل', 'حمل', 'رضاعه', 'جرعه', 'اعراض جانبيه', 'دواء ل', 'علاج', 'التهاب'], en: ['headache', 'pain', 'fever', 'cough', 'cold', 'flu', 'diarrhea', 'allergy', 'blood pressure', 'diabetes', 'pregnant', 'pregnancy', 'breastfeeding', 'dose', 'dosage', 'side effect', 'side effects', 'treatment', 'symptom', 'symptoms', 'medicine for', 'infection'] },
  { id: 'order', ar: ['طلبي', 'طلبيه', 'اوردر', 'تتبع', 'وين الطلب', 'حاله الطلب', 'رقم الطلب', 'طلباتي'], en: ['my order', 'track', 'tracking', 'order status', 'where is my order', 'my orders'] },
  { id: 'pharmacist', ar: ['صيدلي', 'صيدلاني', 'دكتور', 'طبيب', 'استشاره', 'موظف', 'خدمه العملاء', 'واتساب', 'واتس', 'كلم', 'تواصل', 'اتصال', 'رقم التلفون', 'رقم الهاتف', 'رقمكم'], en: ['pharmacist', 'doctor', 'consult', 'consultation', 'human', 'agent', 'support', 'customer service', 'whatsapp', 'contact', 'call', 'phone'] },
  { id: 'returns', ar: ['ارجاع', 'استرجاع', 'استبدال', 'مرتجع', 'رجع', 'ارجع', 'برجع', 'رجعت', 'استرداد'], en: ['return', 'returns', 'refund', 'exchange', 'replace'] },
  { id: 'delivery', ar: ['توصيل', 'شحن', 'يوصل', 'توصل', 'مده التوصيل', 'دليفري'], en: ['delivery', 'deliver', 'shipping', 'ship', 'courier'] },
  { id: 'payment', ar: ['دفع', 'ادفع', 'فيزا', 'ماستر', 'بطاقه', 'كاش', 'نقدا', 'كليك', 'اقساط'], en: ['payment', 'pay', 'visa', 'mastercard', 'card', 'cash', 'apple pay', 'installment'] },
  { id: 'offers', ar: ['عرض', 'عروض', 'خصم', 'خصومات', 'تخفيض', 'تنزيلات', 'كوبون', 'كود', 'بروموكود'], en: ['offer', 'offers', 'discount', 'discounts', 'sale', 'coupon', 'promo', 'deal', 'deals'] },
  { id: 'branches', ar: ['فرع', 'فروع', 'عنوان', 'موقعكم', 'وين مكانكم', 'دوام', 'ساعات العمل', 'مفتوح'], en: ['branch', 'branches', 'address', 'location', 'opening hours', 'working hours', 'open'] },
  { id: 'thanks', ar: ['شكرا', 'مشكور', 'يعطيك العافيه', 'تسلم'], en: ['thanks', 'thank you', 'thx'] },
  { id: 'greeting', ar: ['مرحبا', 'اهلا', 'السلام', 'هلا', 'صباح', 'مساء', 'هاي'], en: ['hello', 'hi', 'hey', 'good morning', 'good evening'] },
];

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasEnglishWord = (text, word) => new RegExp(`(^|[^a-z])${escapeRegExp(word)}([^a-z]|$)`).test(text);

const AR_PREFIXES = ['', 'ال', 'و', 'ب', 'ل', 'ف', 'ك', 'وال', 'بال', 'لل', 'فال', 'كال'];
const AR_MAX_ENDING = 3;
const arabicWordMatches = (token, keyword) => AR_PREFIXES.some((prefix) => {
  const stem = prefix + keyword;
  if (token === stem) return true;
  return keyword.length >= 4 && token.startsWith(stem) && token.length - stem.length <= AR_MAX_ENDING;
});
const hasArabicKeyword = (value, tokens, keyword) => {
  if (!keyword.includes(' ')) return tokens.some((token) => arabicWordMatches(token, keyword));
  // A phrase: its first word may carry a prefix (والدواء ل…), the rest must follow word by word.
  const [first, ...rest] = keyword.split(' ');
  return tokens.some((token, index) => arabicWordMatches(token, first)
    && rest.every((word, offset) => {
      const next = tokens[index + 1 + offset];
      return next === word || (offset === rest.length - 1 && next?.startsWith(word));
    }));
};

const SMALL_TALK = new Set(['greeting', 'thanks']);
const SMALL_TALK_MAX_WORDS = 3;

/** The first matching intent id, 'search' when nothing matches, 'empty' for a blank message. */
export const intentOf = (text) => {
  const value = normalize(text);
  if (!value) return 'empty';
  const tokens = value.split(' ');
  for (const intent of INTENTS) {
    // «مرحبا، عندكم فيتامين د؟» is a question, not just a hello.
    if (SMALL_TALK.has(intent.id) && tokens.length > SMALL_TALK_MAX_WORDS) continue;
    if (intent.ar.some((word) => hasArabicKeyword(value, tokens, word))) return intent.id;
    if (intent.en.some((word) => hasEnglishWord(value, word))) return intent.id;
  }
  return 'search';
};

// Filler words around a product name: «مرحبا، عندكم فيتامين د؟» → «فيتامين د». Written normalised.
const SEARCH_FILLERS = [
  'السلام عليكم', 'مرحبا', 'اهلا', 'هلا', 'هاي', 'hello', 'hi', 'hey',
  'هل يوجد عندكم', 'هل يوجد', 'هل عندكم', 'هل في', 'في عندكم', 'عندكم', 'عندك', 'متوفر', 'متوفره', 'موجود', 'بدي', 'ابغي', 'ابي', 'اريد', 'بدور علي', 'دور علي', 'ابحث عن', 'بحث عن', 'لو سمحت', 'من فضلك', 'اعرف', 'شو', 'ايش', 'شنو', 'سعر', 'كم سعر',
  'do you have', 'do you sell', 'have you got', 'is there', 'i want', 'i need', 'looking for', 'search for', 'find me', 'find', 'please', 'any', 'the price of', 'price of', 'show me', 'what is', 'whats',
].map((filler) => filler.split(' ')).sort((a, b) => b.length - a.length);

/**
 * The product words of a search message, as the visitor wrote them (greetings, filler words and punctuation
 * removed): «مرحبا، عندكم فيتامين د؟» → «فيتامين د».
 */
export const searchTermOf = (text) => {
  const original = String(text ?? '').replace(/[؟?!.,،؛;:"'()[\]{}«»]/g, ' ').split(/\s+/).filter(Boolean);
  const normal = original.map((word) => normalize(word));
  const kept = [];
  for (let index = 0; index < original.length;) {
    const filler = SEARCH_FILLERS.find((words) => words.every((word, offset) => normal[index + offset] === word));
    if (filler) { index += filler.length; continue; }
    kept.push(original[index]);
    index += 1;
  }
  return kept.join(' ').slice(0, 60).trim();
};

const T = {
  welcome: {
    ar: 'أهلًا! أنا «جبل»، مساعدك الذكي 👋\nاسألني عن منتج، التوصيل، الدفع، العروض أو طلبك.',
    en: "Hi! I'm Jabal, your smart assistant 👋\nAsk me about a product, delivery, payment, offers or your order.",
  },
  greeting: { ar: 'أهلًا وسهلًا! كيف بقدر أساعدك اليوم؟', en: 'Hello! How can I help you today?' },
  thanks: { ar: 'العفو! إذا احتجت أي شيء ثاني أنا موجود.', en: "You're welcome! I'm here if you need anything else." },
  health: {
    ar: 'سلامتك! ما بقدر أعطي استشارة طبية أو جرعات. الأفضل تسأل الصيدلي مباشرة، وهو بيساعدك تختار المناسب.',
    en: "Get well soon! I can't give medical advice or doses. Please ask our pharmacist directly; they'll help you choose the right product.",
  },
  pharmacist: { ar: 'تقدر تتواصل مع صيدلي من فريقنا مباشرة:', en: 'You can reach one of our pharmacists directly:' },
  order: { ar: 'تقدر تتابع حالة طلباتك من صفحة «طلباتي» بعد تسجيل الدخول.', en: 'You can follow your orders from the «My orders» page after signing in.' },
  returns: { ar: 'شروط الإرجاع والاستبدال موجودة في سياسة الإرجاع، وتقدر تطلب إرجاع من صفحة طلباتك.', en: 'The return and exchange terms are in our returns policy, and you can request a return from your orders page.' },
  delivery: { ar: 'تكلفة التوصيل ومدته بتظهر لك في السلة وصفحة الدفع حسب مدينتك وعنوانك.', en: 'The delivery cost and time are shown in your cart and at checkout, based on your city and address.' },
  payment: { ar: 'طرق الدفع المتاحة بتظهر لك في صفحة الدفع قبل تأكيد الطلب.', en: 'The available payment methods are shown at checkout before you confirm the order.' },
  offers: { ar: 'هاي أحدث العروض والخصومات عنا:', en: 'Here are our latest offers and discounts:' },
  branches: { ar: 'تقدر تلاقي عناوين التواصل وطرق الوصول لنا في صفحة «تواصل معنا».', en: 'You can find our contact details and how to reach us on the «Contact us» page.' },
  searchAsk: { ar: 'شو اسم المنتج اللي بتدور عليه؟ اكتبلي اسمه وبدورلك عليه.', en: "What's the name of the product you're looking for? Type it and I'll look it up." },
  search: { ar: 'دورتلك على «{q}»، هاي النتائج:', en: 'I searched for "{q}", here are the results:' },
  empty: { ar: 'اكتبلي سؤالك وأنا بساعدك 🙂', en: "Type your question and I'll help 🙂" },
};

const L = {
  whatsapp: { ar: 'كلّم صيدلي على واتساب', en: 'Chat with a pharmacist on WhatsApp' },
  contact: { ar: 'تواصل معنا', en: 'Contact us' },
  orders: { ar: 'طلباتي', en: 'My orders' },
  returnsPolicy: { ar: 'سياسة الإرجاع', en: 'Returns policy' },
  cart: { ar: 'السلة', en: 'Cart' },
  faq: { ar: 'الأسئلة الشائعة', en: 'FAQ' },
  offers: { ar: 'العروض', en: 'Offers' },
  allProducts: { ar: 'كل المنتجات', en: 'All products' },
  results: { ar: 'نتائج «{q}»', en: 'Results for "{q}"' },
};

const pick = (table, lang) => table[lang === 'en' ? 'en' : 'ar'];

/** The quick questions under the welcome message. */
export const suggestions = (lang) => (lang === 'en'
  ? ['Delivery', 'Payment methods', 'Latest offers', 'Track my order', 'Talk to a pharmacist']
  : ['التوصيل', 'طرق الدفع', 'أحدث العروض', 'تتبع طلبي', 'كلّم صيدلي']);

export const welcomeMessage = (lang) => ({ from: 'bot', text: pick(T.welcome, lang), links: [], suggestions: suggestions(lang) });

const contactLinks = (lang, whatsappUrl) => (whatsappUrl
  ? [{ label: pick(L.whatsapp, lang), href: whatsappUrl }, { label: pick(L.contact, lang), to: '/contact' }]
  : [{ label: pick(L.contact, lang), to: '/contact' }]);

/**
 * The answer to one message: { from: 'bot', lang, intent, text, links: [{ label, to | href }] }.
 * `to` is a page of this site, `href` an outside link (opened in a new tab).
 */
export const replyTo = (message, { lang: siteLang = 'ar', whatsappUrl = '' } = {}) => {
  const lang = detectLang(message, siteLang);
  const intent = intentOf(message);
  const reply = (text, links = []) => ({ from: 'bot', lang, intent, text, links });
  switch (intent) {
    case 'empty': return reply(pick(T.empty, lang));
    case 'greeting': return { ...reply(pick(T.greeting, lang)), suggestions: suggestions(lang) };
    case 'thanks': return reply(pick(T.thanks, lang));
    case 'health': return reply(pick(T.health, lang), contactLinks(lang, whatsappUrl));
    case 'pharmacist': return reply(pick(T.pharmacist, lang), contactLinks(lang, whatsappUrl));
    case 'order': return reply(pick(T.order, lang), [{ label: pick(L.orders, lang), to: '/profile?tab=orders' }]);
    case 'returns': return reply(pick(T.returns, lang), [{ label: pick(L.returnsPolicy, lang), to: '/returns-policy' }, { label: pick(L.orders, lang), to: '/profile?tab=orders' }]);
    case 'delivery': return reply(pick(T.delivery, lang), [{ label: pick(L.cart, lang), to: '/cart' }, { label: pick(L.faq, lang), to: '/faq' }]);
    case 'payment': return reply(pick(T.payment, lang), [{ label: pick(L.faq, lang), to: '/faq' }]);
    case 'offers': return reply(pick(T.offers, lang), [{ label: pick(L.offers, lang), to: '/offers' }]);
    case 'branches': return reply(pick(T.branches, lang), [{ label: pick(L.contact, lang), to: '/contact' }]);
    default: {
      const term = searchTermOf(message);
      if (term.length < 2) return reply(pick(T.searchAsk, lang), [{ label: pick(L.allProducts, lang), to: '/products' }]);
      const text = pick(T.search, lang).replace('{q}', term);
      return reply(text, [
        { label: pick(L.results, lang).replace('{q}', term), to: `/products?search=${encodeURIComponent(term)}` },
        { label: pick(L.allProducts, lang), to: '/products' },
      ]);
    }
  }
};
