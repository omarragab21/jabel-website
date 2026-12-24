<template>
  <!-- المحفظة: the signed-in customer's balance and what happened to it (GET /v1/website/wallet). -->
  <section class="wallet-tab" data-testid="wallet-tab" :aria-busy="loading">
    <header class="view-header">
      <h2 class="view-title">{{ t('profile.wallet') }}</h2>
    </header>

    <div v-if="loading && !wallet" class="wallet-skeleton" data-testid="wallet-loading" aria-hidden="true">
      <span></span><span></span><span></span>
    </div>

    <div v-else-if="failed && !wallet" class="wallet-state" role="alert" data-testid="wallet-error">
      <p>{{ t('profile.wallet_load_failed') }}</p>
      <button type="button" class="wallet-btn" data-testid="wallet-retry" @click="load(1)">{{ t('common.retry') || t('checkout.retry') }}</button>
    </div>

    <template v-else-if="wallet">
      <p v-if="!wallet.active" class="wallet-inactive" role="status" data-testid="wallet-inactive">{{ t('profile.wallet_inactive') }}</p>

      <div class="wallet-balance-card" data-testid="wallet-balance">
        <span class="balance-label">{{ t('profile.wallet_balance') }}</span>
        <span class="balance-amount"><PriceText :value="wallet.balance" :currency="currency" /></span>
        <p class="balance-hint">{{ t('profile.wallet_hint') }}</p>
      </div>

      <div class="wallet-stats">
        <div class="wallet-stat" data-testid="wallet-pending">
          <span class="stat-label">{{ t('profile.wallet_pending_refunds') }}</span>
          <span class="stat-value"><PriceText :value="wallet.pendingRefunds" :currency="currency" /></span>
        </div>
        <div class="wallet-stat" data-testid="wallet-spent">
          <span class="stat-label">{{ t('profile.wallet_total_spent') }}</span>
          <span class="stat-value"><PriceText :value="wallet.totalSpent" :currency="currency" /></span>
        </div>
        <div class="wallet-stat" data-testid="wallet-refunded">
          <span class="stat-label">{{ t('profile.refund_amount') }}</span>
          <span class="stat-value"><PriceText :value="wallet.totalRefunded" :currency="currency" /></span>
        </div>
      </div>

      <h3 class="wallet-history-title">{{ t('profile.transaction_log') }}</h3>
      <p v-if="!transactions.length" class="wallet-empty" data-testid="wallet-empty">{{ t('profile.wallet_empty') }}</p>
      <ul v-else class="wallet-list" data-testid="wallet-list">
        <li v-for="row in transactions" :key="row.id" class="wallet-row" :class="row.direction" data-testid="wallet-row">
          <span class="row-icon" aria-hidden="true">{{ row.direction === 'credit' ? '+' : row.direction === 'debit' ? '−' : '…' }}</span>
          <span class="row-main">
            <span class="row-type">{{ typeLabel(row.type) }}</span>
            <span v-if="row.reason" class="row-reason"><bdi>{{ walletReasonText(row.reason, locale) }}</bdi></span>
            <span v-if="row.createdAt" class="row-date">{{ dateText(row.createdAt) }}</span>
          </span>
          <span class="row-amount"><bdi dir="ltr">{{ row.direction === 'credit' ? '+' : row.direction === 'debit' ? '-' : '' }}{{ formatPrice(row.amount, { fraction: 'fixed' }) }}</bdi> <span class="row-currency">{{ currency }}</span></span>
        </li>
      </ul>

      <p v-if="failed" class="wallet-more-error" role="alert">{{ t('profile.wallet_load_failed') }}</p>
      <button v-if="page < lastPage" type="button" class="wallet-btn" :disabled="loading" data-testid="wallet-more" @click="load(page + 1)">{{ t('profile.wallet_load_more') }}</button>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PriceText from '../../../components/PriceText.vue';
import { useSettings } from '../../../composables/useSettings';
import { toWalletTransaction, toWalletView } from '../../../domain/wallet/customerWallet';
import { walletReasonText } from '../../../domain/wallet/walletReason';
import { walletService } from '../../../services/walletService';
import { formatPrice } from '../../../utils/price';

const { t, te, locale } = useI18n();
const { currency } = useSettings();

const wallet = ref(null);
const rows = ref([]);
const page = ref(1);
const lastPage = ref(1);
const loading = ref(false);
const failed = ref(false);

// Newest first, whatever page they came from.
const transactions = computed(() => [...rows.value].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)));

const typeLabel = (type) => (te(`profile.wallet_types.${type}`) ? t(`profile.wallet_types.${type}`) : type);
const dateText = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(locale.value === 'ar' ? 'ar-JO' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const load = async (target = 1) => {
  loading.value = true;
  failed.value = false;
  try {
    const result = await walletService.getWalletPage(target);
    const view = toWalletView(result.wallet);
    wallet.value = view;
    const incoming = (Array.isArray(result.wallet?.transactions) ? result.wallet.transactions : (result.wallet?.transactions?.data || [])).map(toWalletTransaction);
    const known = new Set(target === 1 ? [] : rows.value.map((row) => row.id));
    rows.value = (target === 1 ? [] : rows.value).concat(incoming.filter((row) => !known.has(row.id)));
    page.value = result.page;
    lastPage.value = result.lastPage;
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
};

onMounted(() => load(1));
</script>

<style scoped>
.wallet-tab { display: flex; flex-direction: column; gap: 16px; font-family: 'IBM Plex Sans Arabic', sans-serif; color: #0f172a; }
.view-title { margin: 0; font-size: 20px; font-weight: 700; }
.wallet-balance-card { display: flex; flex-direction: column; gap: 6px; padding: 20px; border-radius: 12px; background: #267B00; color: #fff; }
.balance-label { font-size: 14px; opacity: 0.9; }
.balance-amount { font-size: 28px; font-weight: 700; line-height: 1.2; }
.balance-hint { margin: 4px 0 0; font-size: 13px; line-height: 1.6; opacity: 0.92; }
.wallet-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
.wallet-stat { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; }
.stat-label { font-size: 13px; color: #475569; }
.stat-value { font-size: 16px; font-weight: 700; }
.wallet-history-title { margin: 8px 0 0; font-size: 16px; font-weight: 700; }
.wallet-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.wallet-row { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; }
.row-icon { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; background: #f1f5f9; font-weight: 700; flex: none; }
.wallet-row.credit .row-icon { background: #ecfdf5; color: #047857; }
.wallet-row.debit .row-icon { background: #fef2f2; color: #b91c1c; }
.wallet-row.pending .row-icon { background: #fffbeb; color: #b45309; }
.row-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.row-type { font-weight: 600; font-size: 14px; }
.row-reason, .row-date { font-size: 12px; color: #475569; overflow-wrap: anywhere; }
.row-amount { font-weight: 700; font-size: 14px; white-space: nowrap; }
.wallet-row.credit .row-amount { color: #047857; }
.wallet-row.debit .row-amount { color: #b91c1c; }
.row-currency { font-weight: 500; font-size: 12px; color: #475569; }
.wallet-empty, .wallet-state p { margin: 0; padding: 24px 16px; text-align: center; color: #475569; border: 1px dashed #cbd5e1; border-radius: 12px; }
.wallet-state { display: flex; flex-direction: column; gap: 12px; align-items: center; }
.wallet-inactive { margin: 0; padding: 10px 14px; border-radius: 10px; background: #fffbeb; color: #92400e; font-size: 14px; }
.wallet-more-error { margin: 0; color: #b91c1c; font-size: 13px; }
.wallet-btn { align-self: center; min-height: 44px; padding: 0 24px; border: 0; border-radius: 8px; background: #267B00; color: #fff; font: 700 14px 'IBM Plex Sans Arabic', sans-serif; cursor: pointer; }
.wallet-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.wallet-skeleton { display: grid; gap: 12px; }
.wallet-skeleton span { display: block; height: 88px; border-radius: 12px; background: #f1f5f9; }
</style>
