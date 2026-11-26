import api from '../config/axios';

export const authService = {
  /**
   * Customer login
   */
  async login(credentials) {
    const response = await api.post('/v1/auth/login', credentials);
    return response.data;
  },

  /**
   * Google / Apple sign-in: swaps the Google / Apple identity ({ id_token, provider, provider_id, email, name }) for the site's own session (same answer as login)
   */
  async socialLogin(payload) {
    const response = await api.post('/v1/auth/social-login', payload);
    return response.data;
  },

  /**
   * Customer registration
   */
  async register(userData) {
    const response = await api.post('/v1/auth/register', userData);
    return response.data;
  },

  /**
   * Customer logout
   */
  async logout() {
    const response = await api.post('/v1/auth/logout');
    return response.data;
  },

  /**
   * Fetch current authenticated customer profile & wallet balance
   */
  async getUserProfile() {
    const response = await api.get('/v1/website/profile');
    return response.data?.data || response.data;
  },

  /**
   * Update customer profile info
   */
  async updateProfile(profileData) {
    const response = await api.post('/v1/website/profile', profileData);
    return response.data;
  },

  /**
   * Change customer password
   */
  async changePassword(passwordData) {
    const response = await api.put('/v1/website/profile/password', passwordData);
    return response.data;
  },

  /**
   * Fetch wallet balance & transactions
   */
  async getWallet() {
    const response = await api.get('/frontend/wallet');
    return response.data?.data || response.data;
  },

  /**
   * Customer addresses
   */
  async getAddresses() {
    const response = await api.get('/v1/website/addresses');
    return response.data?.data || response.data;
  },

  async addAddress(addressData) {
    const response = await api.post('/v1/website/addresses', addressData);
    return response.data?.data || response.data;
  },

  async deleteAddress(addressId) {
    const response = await api.delete(`/v1/website/addresses/${addressId}`);
    return response.data;
  },
};

export default authService;
