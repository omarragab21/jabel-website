import { getCached, parseDataResponse } from './apiClient';

// The store API has no customer wallet yet (only the dashboard's), so asking for it answers 404. Turn this on when
// GET /v1/website/wallet exists.
export const WALLET_ENDPOINT_AVAILABLE = false;

// The signed-in customer's own wallet. Never cached: the balance changes with every order, refund and admin credit.
export const walletService = {
  async getWallet() {
    if (!WALLET_ENDPOINT_AVAILABLE) return null;
    return parseDataResponse(await getCached('/v1/website/wallet', {}, { cache: false, persist: false }));
  },
};

export default walletService;
