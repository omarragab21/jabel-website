// «نوع الدعم» in the contact form: the list saved in the dashboard (Settings key `contact_subjects`, a JSON list of
// { id, name_ar, name_en }), in its order. Keep the defaults equal to dashboard/src/domain/namedLists.js.
export const DEFAULT_CONTACT_SUBJECTS = Object.freeze([
  { id: 'product', name_ar: 'استفسار عن منتج', name_en: 'Product Inquiry' },
  { id: 'maintenance', name_ar: 'طلب صيانة وتركيب', name_en: 'Maintenance & Installation' },
  { id: 'order', name_ar: 'استفسار عن طلب أو شحنة', name_en: 'Order or Shipment Inquiry' },
  { id: 'complaint', name_ar: 'شكوى أو اقتراح', name_en: 'Complaint or Suggestion' },
  { id: 'other', name_ar: 'أخرى', name_en: 'Other' },
]);

const text = (value) => (typeof value === 'string' ? value.trim() : '');

/** The choices as { value, label }: `value` is the text sent with the message (always the Arabic name when there is one). */
export const contactSubjects = (saved, lang = 'ar') => {
  let list = saved;
  if (typeof list === 'string') {
    try { list = JSON.parse(list); } catch { list = null; }
  }
  const named = (Array.isArray(list) ? list : []).filter((item) => text(item?.name_ar) || text(item?.name_en));
  const seen = new Set();
  return (named.length ? named : DEFAULT_CONTACT_SUBJECTS)
    .map((item) => {
      const ar = text(item.name_ar);
      const en = text(item.name_en);
      return { value: ar || en, label: lang === 'en' ? en || ar : ar || en };
    })
    .filter((item) => !seen.has(item.value) && seen.add(item.value));
};
