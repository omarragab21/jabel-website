// Which of the customer's orders a return can be asked for. The API takes a return for a delivered order that is paid
// and answers 422 otherwise; a cash-on-delivery order stays unpaid until the shop records the payment.
// The orders API says nothing about earlier returns (and an order stays delivered after all of it came back), so what
// is left of each line is worked out from the customer's returns.

const lower = (value) => String(value ?? '').trim().toLowerCase();
const list = (value) => (Array.isArray(value) ? value : []);

export const isDeliveredOrder = (order) => ['delivered', 'completed'].includes(lower(order?.status));
export const isPaidOrder = (order) => lower(order?.payment_status) === 'paid';

// A refused return gives its units back; every other one (pending, processing, approved, refunded) holds them.
const isRejected = (ret) => ['rejected', 'declined'].includes(lower(ret?.status));

export const returnLineKey = (item) => String(item?.order_item_id || item?.orderItemId || item?.id || '');

/** Units of one order line that are in a return of that order. */
export const returnedQuantity = (order, item, returns) => {
  const key = returnLineKey(item);
  const orderId = String(order?.id ?? '');
  if (!key || !orderId) return 0;
  return list(returns)
    .filter((ret) => String(ret?.orderId ?? ret?.order_id ?? '') === orderId && !isRejected(ret))
    .flatMap((ret) => list(ret.items))
    .filter((line) => String(line?.orderItemId ?? line?.order_item_id ?? line?.id ?? '') === key)
    .reduce((total, line) => total + (Number(line.quantity) || 0), 0);
};

/** Units still open for a return: the server's own number when it sends one, else bought minus returned. */
export const returnableQuantity = (order, item, returns) => {
  const sent = item?.returnable_quantity ?? item?.available_quantity;
  if (sent !== null && sent !== undefined && sent !== '' && Number.isFinite(Number(sent))) return Math.max(0, Number(sent));
  return Math.max(0, (Number(item?.quantity) || 0) - returnedQuantity(order, item, returns));
};

const orderLines = (order) => list(order?.items || order?.products);

/** Something is left of at least one line. An order listed without its lines is left to the server to judge. */
const hasUnitsLeft = (order, returns) => {
  const lines = orderLines(order);
  return !lines.length || lines.some((item) => returnableQuantity(order, item, returns) > 0);
};

export const hasReturnableItems = (order, returns) =>
  isDeliveredOrder(order) && isPaidOrder(order) && hasUnitsLeft(order, returns);

const deliveredOrders = (orders) => list(orders).filter(isDeliveredOrder);

/**
 * The delivered orders as the return form lists them: an order with nothing left to return is not listed, an unpaid
 * one is listed but cannot be chosen.
 */
export const returnOrderChoices = (orders, returns) => deliveredOrders(orders)
  .filter((order) => hasUnitsLeft(order, returns))
  .map((order) => ({ order, eligible: isPaidOrder(order) }));

/**
 * What to say under the list: nothing delivered, all of it already returned, nothing of it paid, some of it not paid,
 * or nothing at all.
 */
export const returnOrdersNotice = (choices, orders) => {
  if (!choices.length) return deliveredOrders(orders).length ? 'all_returned' : 'none_delivered';
  const eligible = choices.filter((choice) => choice.eligible).length;
  if (!eligible) return 'none_paid';
  return eligible < choices.length ? 'some_unpaid' : '';
};
