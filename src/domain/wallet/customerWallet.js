// The signed-in customer's wallet (GET /v1/website/wallet), as checkout needs it.
// Checkout must never be blocked by the wallet: anything unexpected reads as a balance of 0.

const money = (value) => Math.round((Number(value) || 0) * 100) / 100;

/** The spendable balance from the wallet answer (`{ data: { balance } }` or the wallet object itself); never negative. */
export const walletBalanceOf = (wallet) => {
  const body = wallet && typeof wallet === 'object' && wallet.data && typeof wallet.data === 'object' && !Array.isArray(wallet.data) ? wallet.data : wallet;
  if (!body || typeof body !== 'object') return 0;
  if (body.is_active === false || body.is_active === 0) return 0;
  const balance = money(body.balance);
  return balance > 0 ? balance : 0;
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
