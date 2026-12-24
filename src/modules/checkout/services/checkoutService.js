import api from '../../../config/axios';
import { toSiteOrderPayload } from '../../../domain/orders/siteOrder';
import { requireOpenSite } from '../../../services/siteStatusService';
import { couponService } from '../../../services/couponService';

const checkoutRequestOptions = (idempotencyKey) => ({
  timeout: 30_000,
  headers: {
    'Idempotency-Key': idempotencyKey,
    'X-Checkout-Id': idempotencyKey,
  },
});

export const checkoutService = {
  validateCoupon: (code, amount, items) => couponService.validate(code, amount, items),

  // Both calls resolve with the full axios response: the checkout safety helpers
  // (extractCreatedOrder / extractPaymentUrl) read `response.data` and the HTTP status.
  async createOrder(orderData, idempotencyKey) {
    await requireOpenSite();
    return api.post('/v1/website/orders', toSiteOrderPayload(orderData), checkoutRequestOptions(idempotencyKey));
  },

  async createPaytabsCheckout(payload, idempotencyKey) {
    await requireOpenSite();
    return api.post('/frontend/paytabs/checkout', payload, checkoutRequestOptions(idempotencyKey));
  },
};

export default checkoutService;
