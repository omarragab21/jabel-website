// What the contact form sends to POST /v1/website/contacts.

// The API accepts only these message types (lowercase). The contact form's subjects are free text (Arabic or
// English), so each one is mapped to the closest type; anything unknown is a general inquiry.
const CONTACT_TYPES = ['support', 'inquiry', 'complaint', 'suggestion'];
const CONTACT_SUBJECT_TYPES = {
  'استفسار عن منتج': 'inquiry',
  'طلب صيانة وتركيب': 'support',
  'استفسار عن طلب أو شحنة': 'inquiry',
  'شكوى أو اقتراح': 'complaint',
  'أخرى': 'inquiry',
};
export const contactTypeOf = (value) => {
  const text = String(value || '').trim();
  const lower = text.toLowerCase();
  if (CONTACT_TYPES.includes(lower)) return lower;
  return CONTACT_SUBJECT_TYPES[text] || 'inquiry';
};

// POST /v1/website/contacts has no `subject` field yet, so the subject the visitor chose does not reach the dashboard.
// Turn this on once the backend confirms the field.
const CONTACTS_API_HAS_SUBJECT = false;

/** The body of POST /v1/website/contacts. */
export const contactPayload = (messageData, { withSubject = CONTACTS_API_HAS_SUBJECT } = {}) => ({
  name: messageData.name,
  email: messageData.email,
  phone: messageData.phone,
  type: contactTypeOf(messageData.type || messageData.subject),
  ...(withSubject && messageData.subject ? { subject: messageData.subject } : {}),
  message: messageData.message,
});
