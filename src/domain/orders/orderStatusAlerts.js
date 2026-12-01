// Detects changes in the signed-in customer's orders (status changes and orders placed elsewhere).
// The first check only records the current statuses; it never announces existing orders.

export const SEEN_KEY = 'order_status_seen';

const STATUS_TEXT = {
  pending: ['قيد المراجعة', 'Under review'],
  paid_confirmed: ['تم تأكيد الطلب', 'Order confirmed'],
  processing: ['قيد التجهيز', 'Being prepared'],
  shipped: ['تم الشحن', 'Shipped'],
  in_transit: ['الطلب في الطريق', 'On the way'],
  delivered: ['تم التسليم', 'Delivered'],
  cancelled: ['تم إلغاء الطلب', 'Cancelled'],
};

export const statusText = (status, lang = 'ar') => {
  const pair = STATUS_TEXT[String(status || '').toLowerCase()];
  return pair ? pair[lang === 'en' ? 1 : 0] : String(status || '');
};

export const snapshotOf = (orders = []) => Object.fromEntries(
  orders.filter((order) => order?.id !== undefined && order?.id !== null).map((order) => [String(order.id), String(order.status || '')]),
);

/** { snapshot, changes: [{ order, kind: 'placed'|'status', from }] } — changes is empty without a previous snapshot. */
export const findOrderChanges = (orders = [], previous = null) => {
  const snapshot = snapshotOf(orders);
  if (!previous || typeof previous !== 'object') return { snapshot, changes: [] };
  const changes = [];
  orders.forEach((order) => {
    const before = previous[String(order.id)];
    if (before === undefined) changes.push({ order, kind: 'placed', from: '' });
    else if (before !== String(order.status || '')) changes.push({ order, kind: 'status', from: before });
  });
  return { snapshot, changes };
};

export const toOrderToast = ({ order, kind }, lang = 'ar') => {
  const number = order.order_number || order.orderNumber || `#${order.id}`;
  const en = lang === 'en';
  if (kind === 'placed') {
    return { title: en ? 'Order received' : 'تم استلام طلبك', body: en ? `Order ${number} was received and is ${statusText(order.status, 'en')}.` : `استُلم الطلب ${number} وحالته: ${statusText(order.status, 'ar')}.`, link: '/profile?tab=orders' };
  }
  return { title: en ? `Update on order ${number}` : `تحديث على الطلب ${number}`, body: en ? `The order is now: ${statusText(order.status, 'en')}.` : `أصبحت حالة الطلب: ${statusText(order.status, 'ar')}.`, link: '/profile?tab=orders' };
};

// ---- Return requests: the same idea, one snapshot of statuses per browser.
export const RETURN_SEEN_KEY = 'return_status_seen';

const RETURN_TEXT = {
  pending: ['قيد المراجعة', 'Under review'],
  approved: ['تمت الموافقة', 'Approved'],
  rejected: ['مرفوض', 'Rejected'],
  completed: ['تم الاسترجاع', 'Refunded'],
};

export const returnStatusText = (status, lang = 'ar') => {
  const pair = RETURN_TEXT[String(status || '').toLowerCase()];
  return pair ? pair[lang === 'en' ? 1 : 0] : String(status || '');
};

const returnSnapshot = (returns = []) => Object.fromEntries(
  returns.filter((ret) => ret?.id !== undefined && ret?.id !== null).map((ret) => [String(ret.id), String(ret.status || '')]),
);

/** { snapshot, changes: [{ ret, kind: 'status' }] } — empty on the first check, and only for a status that really changed. */
export const findReturnChanges = (returns = [], previous = null) => {
  const snapshot = returnSnapshot(returns);
  if (!previous || typeof previous !== 'object') return { snapshot, changes: [] };
  const changes = [];
  returns.forEach((ret) => {
    const before = previous[String(ret.id)];
    if (before !== undefined && before !== String(ret.status || '')) changes.push({ ret, kind: 'status' });
  });
  return { snapshot, changes };
};

export const toReturnToast = ({ ret }, lang = 'ar') => {
  const number = ret.returnNumber || ret.return_number || `#${ret.id}`;
  const en = lang === 'en';
  const note = String(ret.adminNotes || '').trim();
  const status = String(ret.status || '').toLowerCase();
  const title = status === 'approved'
    ? (en ? `Return request ${number} approved` : `تمت الموافقة على طلب الإرجاع ${number}`)
    : status === 'rejected'
      ? (en ? `Return request ${number} rejected` : `تم رفض طلب الإرجاع ${number}`)
      : (en ? `Update on return request ${number}` : `تحديث على طلب الإرجاع ${number}`);
  const base = en ? `The request is now: ${returnStatusText(status, 'en')}.` : `أصبحت حالة الطلب: ${returnStatusText(status, 'ar')}.`;
  return { title, body: note ? `${base} ${en ? 'Note' : 'ملاحظة الإدارة'}: ${note}` : base, link: '/profile?tab=returns' };
};
