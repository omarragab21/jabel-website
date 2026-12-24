import api from '../../../config/axios';
import { requireOpenSite } from '../../../services/siteStatusService';
import { toSiteOrderPayload } from '../../../domain/orders/siteOrder';

export const paymentService = {
  // Card payments (PayTabs) are not part of the Tijara API yet (not in the Postman collection); the checkout
  // offers cash on delivery only, so this is reached only if card payment is switched back on.
  verifyPaytabsOrder(payload, config) {
    return api.post('/frontend/paytabs/order', payload, config);
  },

  // The order itself goes to the same endpoint as every checkout: POST /v1/website/orders.
  async createFallbackOrder(payload, config) {
    await requireOpenSite();
    return api.post('/v1/website/orders', toSiteOrderPayload(payload), config);
  },
};
