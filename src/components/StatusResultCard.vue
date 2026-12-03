<template>
  <!-- A full-width result card (payment failure, order failure): status icon, title, text, an info box and two actions. -->
  <section class="status-result" :class="`is-${variant}`" role="alert" :data-testid="testid">
    <div class="status-card">
      <header class="status-head">
        <span class="status-icon" aria-hidden="true">
          <svg v-if="variant === 'error'" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          <svg v-else width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg>
        </span>
        <h1 class="status-title">{{ title }}</h1>
        <p class="status-desc">{{ description }}</p>
      </header>

      <div v-if="metaTitle || metaText" class="status-meta" :data-testid="`${testid}-meta`">
        <strong v-if="metaTitle"><bdi>{{ metaTitle }}</bdi></strong>
        <span v-if="metaText">{{ metaText }}</span>
      </div>

      <div class="status-actions">
        <button type="button" class="status-btn primary" :disabled="busy" :data-testid="`${testid}-retry`" @click="$emit('primary')">{{ primaryLabel }}</button>
        <button v-if="secondaryLabel" type="button" class="status-btn secondary" :data-testid="`${testid}-back`" @click="$emit('secondary')">{{ secondaryLabel }}</button>
      </div>
    </div>
  </section>
</template>

<script setup>
defineProps({
  variant: { type: String, default: 'error', validator: (value) => ['error', 'warning'].includes(value) },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  metaTitle: { type: String, default: '' },
  metaText: { type: String, default: '' },
  primaryLabel: { type: String, required: true },
  secondaryLabel: { type: String, default: '' },
  busy: { type: Boolean, default: false },
  testid: { type: String, default: 'status-result' },
});
defineEmits(['primary', 'secondary']);
</script>

<style scoped>
/* other_desgin_cases/furniture-payment-failure + furniture-order-failure: main 40px 120px, card 1200 × auto. */
.status-result { --status-color: #e53333; --status-soft: #fee2e2; display: flex; justify-content: center; padding: 40px 120px; background: #f8fafc; font-family: 'IBM Plex Sans Arabic', sans-serif; }
.status-result.is-warning { --status-color: #f59e1f; --status-soft: #fff5e3; }
.status-card { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 24px; width: 100%; max-width: 1200px; padding: 32px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
.status-head { display: flex; flex-direction: column; align-items: center; gap: 16px; max-width: 560px; text-align: center; }
.status-icon { display: flex; align-items: center; justify-content: center; width: 80px; height: 80px; border-radius: 9999px; background: var(--status-soft); color: var(--status-color); }
.status-title { margin: 0; font-size: 32px; line-height: 48px; font-weight: 700; color: var(--status-color); }
.status-desc { margin: 0; font-size: 18px; line-height: 27px; font-weight: 400; color: #64748b; }
.status-meta { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; max-width: 500px; padding: 16px; background: #f1f5f9; border-radius: 8px; text-align: center; }
.status-meta strong { font-size: 16px; line-height: 24px; font-weight: 700; color: #000; }
.status-meta span { font-size: 14px; line-height: 21px; color: #64748b; }
.status-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; }
.status-btn { box-sizing: border-box; height: 56px; padding: 16px 32px; border-radius: 6px; font: 700 16px/24px 'IBM Plex Sans Arabic', sans-serif; cursor: pointer; transition: background 0.15s, color 0.15s; }
.status-btn.primary { border: 0; background: var(--color-brand-primary, #000); color: var(--color-brand-contrast, #fff); }
.status-btn.primary:hover { background: var(--color-button-hover); }
.status-btn.primary:active { background: var(--color-button-active); }
.status-btn.primary:disabled { background: var(--color-disabled-bg); color: var(--color-disabled-text); cursor: not-allowed; }
.status-btn.secondary { border: 1.5px solid #000; background: #fff; color: #000; }
.status-btn.secondary:hover { background: #f8fafc; }
.status-btn:focus-visible { outline: 3px solid var(--color-brand-ring, rgba(0, 0, 0, 0.35)); outline-offset: 2px; }

@media (max-width: 1024px) { .status-result { padding: 32px 24px; } }
@media (max-width: 640px) {
  .status-result { padding: 24px 16px; }
  .status-card { padding: 28px 16px; gap: 20px; }
  .status-icon { width: 64px; height: 64px; }
  .status-icon svg { width: 32px; height: 32px; }
  .status-title { font-size: 24px; line-height: 36px; }
  .status-desc { font-size: 16px; line-height: 24px; }
  .status-actions { flex-direction: column; width: 100%; gap: 12px; }
  .status-btn { width: 100%; height: 52px; padding: 14px 20px; }
}
</style>
