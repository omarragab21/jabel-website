// Which of the customer's orders a return can be asked for. The API takes a return for a delivered order that is paid
// and answers 422 otherwise; a cash-on-delivery order stays unpaid until the shop records the payment.

const lower = (value) => String(value ?? '').trim().toLowerCase();

export const isDeliveredOrder = (order) => ['delivered', 'completed'].includes(lower(order?.status));
export const isPaidOrder = (order) => lower(order?.payment_status) === 'paid';

/** The delivered orders as the return form lists them; the ones that are not paid are shown but cannot be chosen. */
export const returnOrderChoices = (orders) => (Array.isArray(orders) ? orders : [])
  .filter(isDeliveredOrder)
  .map((order) => ({ order, eligible: isPaidOrder(order) }));

/** What to say under the list: nothing delivered, nothing of it paid, some of it not paid, or nothing at all. */
export const returnOrdersNotice = (choices) => {
  if (!choices.length) return 'none_delivered';
  const eligible = choices.filter((choice) => choice.eligible).length;
  if (!eligible) return 'none_paid';
  return eligible < choices.length ? 'some_unpaid' : '';
};
