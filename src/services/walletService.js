import api from '../config/axios';
import { getCached, parseDataResponse } from './apiClient';

// GET /v1/website/wallet answers the signed-in customer's own wallet (checked on staging 2026-12-21).
export const WALLET_ENDPOINT_AVAILABLE = true;

// Never cached: the balance changes with every order, refund and admin credit.
export const walletService = {
  /** The wallet object only (checkout reads the balance from it). */
  async getWallet() {
    if (!WALLET_ENDPOINT_AVAILABLE) return null;
    return parseDataResponse(await getCached('/v1/website/wallet', {}, { cache: false, persist: false }));
  },

  /** One page of the wallet with its transactions: { wallet, page, lastPage }. */
  async getWalletPage(page = 1, perPage = 15) {
    const { data } = await api.get('/v1/website/wallet', { params: { page, per_page: perPage } });
    const meta = data?.meta || {};
    return { wallet: data?.data ?? data, page: Number(meta.current_page) || page, lastPage: Number(meta.last_page) || 1 };
  },
};

export default walletService;
