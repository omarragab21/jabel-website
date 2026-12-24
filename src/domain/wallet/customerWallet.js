// The signed-in customer's wallet (GET /v1/website/wallet), as checkout needs it.
// Checkout must never be blocked by the wallet: anything unexpected reads as a balance of 0.

const money = (value) => Math.round((Number(value) || 0) * 100) / 100;

/** The spendable balance from the wallet answer (`{ data: { balance } }` or the wallet object itself); never negative. */
export const walletBalanceOf = (wallet) => {
  const body = wallet && typeof wallet === 'object' && wallet.data && typeof wallet.data === 'object' && !Array.isArray(wallet.data) ? wallet.data : wallet;
  if (!body || typeof body !== 'object') return 0;
  if (body.is_active === false || body.is_active === 0) return 0;
  // available_balance is what can be spent (the balance less money held for refunds); older answers only had `balance`.
  const balance = money(body.available_balance ?? body.balance);
  return balance > 0 ? balance : 0;
};

/** True when the wallet alone pays the whole order. The API takes payment_method "wallet" for a full payment only. */
export const walletCoversTotal = (grandTotal, balance) => {
  const total = money(Math.max(0, Number(grandTotal) || 0));
  return total > 0 && money(Math.max(0, Number(balance) || 0)) >= total;
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const numberOrNull = (value) => (value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value));

/**
 * One wallet transaction. Same rules as the dashboard and the mobile app: the balance before and after tell the
 * direction; a refund that only holds money is "pending".
 * @returns {{ id: string, type: string, direction: 'credit'|'debit'|'pending', amount: number, reason: string, createdAt: string }}
 */
export const toWalletTransaction = (row = {}) => {
  const type = text(row.type).toLowerCase();
  const meta = row.meta && typeof row.meta === 'object' ? row.meta : {};
  const before = numberOrNull(row.balance_before);
  const after = numberOrNull(row.balance_after);
  const pendingRow = type === 'refund_hold' || type === 'refund_release' || meta.pending_refund === true;
  let direction;
  if (before !== null && after !== null && before !== after) direction = after > before ? 'credit' : 'debit';
  else if (pendingRow) direction = 'pending';
  else {
    const hint = text(meta.direction).toLowerCase();
    if (hint === 'deduct' || hint === 'debit') direction = 'debit';
    else if (hint === 'add' || hint === 'credit') direction = 'credit';
    else direction = ['withdrawal', 'purchase', 'payment'].includes(type) ? 'debit' : 'credit';
  }
  return {
    id: String(row.id ?? ''),
    type,
    direction,
    amount: Math.abs(money(row.amount)),
    reason: text(row.reason) || text(row.description),
    createdAt: text(row.created_at),
  };
};

/** The wallet answer (`data`) as the profile tab shows it. Transactions come newest first. */
export const toWalletView = (raw) => {
  const body = raw && typeof raw === 'object' ? raw : {};
  const rows = Array.isArray(body.transactions) ? body.transactions
    : (body.transactions && Array.isArray(body.transactions.data) ? body.transactions.data : []);
  return {
    balance: money(body.available_balance ?? body.balance),
    pendingRefunds: money(body.pending_refunds_balance ?? body.pending_balance),
    totalSpent: money(body.total_spent),
    totalRefunded: money(body.total_refunded),
    totalDeposited: money(body.total_deposited),
    active: !(body.is_active === false || body.is_active === 0),
    transactions: rows.map(toWalletTransaction)
      .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)),
  };
};

/** What the wallet pays and what is left to pay, for an order total and a balance. */
export const walletSplit = (grandTotal, balance, useWallet = true) => {
  const total = money(Math.max(0, Number(grandTotal) || 0));
  const available = money(Math.max(0, Number(balance) || 0));
  if (!useWallet || available <= 0) return { walletPayment: 0, remaining: total, fullyPaid: false };
  const walletPayment = money(Math.min(available, total));
  const remaining = money(Math.max(0, total - walletPayment));
  return { walletPayment, remaining, fullyPaid: remaining <= 0 && walletPayment > 0 };
};
