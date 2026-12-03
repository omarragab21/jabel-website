<template>
  <!-- other_desgin_cases/furniture-payment-failure -->
  <div class="payment-failure-page" :dir="lang === 'en' ? 'ltr' : 'rtl'" data-testid="payment-failure">
    <div class="container">
      <CheckoutProgress :current-step="5" :steps="steps" failure="error" />
    </div>
    <StatusResultCard
      variant="error"
      testid="payment-failure-card"
      :title="text.title"
      :description="text.desc"
      :meta-title="errorCode ? `${text.codeLabel}: ${errorCode}` : text.noCharge"
      :meta-text="errorCode ? text.noCharge : text.cartKept"
      :primary-label="text.retry"
      :secondary-label="text.back"
      @primary="router.push({ path: '/checkout', query: { step: 'review' } })"
      @secondary="router.push({ path: '/checkout', query: { step: 'payment' } })"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import CheckoutProgress from '../../checkout/components/CheckoutProgress.vue';
import StatusResultCard from '../../../components/StatusResultCard.vue';
import { paymentErrorCode, statusText } from '../../../domain/site/statusStates';

// IMPORTANT: This page must NEVER clear the cart.
// The backend redirects here when payment is cancelled or fails.
const router = useRouter();
const route = useRoute();
const { t, locale } = useI18n();

const lang = computed(() => (locale.value === 'en' ? 'en' : 'ar'));
const text = computed(() => statusText('paymentFailed', lang.value));
const errorCode = computed(() => paymentErrorCode(route.query));
const steps = computed(() => [
  { id: 1, label: t('checkout.step_cart') },
  { id: 2, label: t('checkout.step_address') },
  { id: 3, label: t('checkout.step_payment') },
  { id: 4, label: t('checkout.step_review') },
  { id: 5, label: t('checkout.step_confirmation') },
]);
</script>

<style scoped>
/* Clears the fixed site header the same way the checkout page does. */
.payment-failure-page { min-height: 60vh; padding-top: 120px; background: #f8fafc; }
@media (max-width: 1024px) { .payment-failure-page { padding-top: 24px; } }
</style>
