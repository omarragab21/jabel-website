import { getCached, parseDataResponse } from './apiClient';

// The signed-in customer's own wallet. Never cached: the balance changes with every order, refund and admin credit.
export const walletService = {
  async getWallet() {
    return parseDataResponse(await getCached('/v1/website/wallet', {}, { cache: false, persist: false }));
  },
};

export default walletService;
