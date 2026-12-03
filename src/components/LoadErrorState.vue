<template>
  <!-- other_desgin_cases/furniture-network-error: the data of this part of the page could not be loaded. -->
  <div class="load-error" role="alert" data-testid="load-error">
    <span class="load-error-icon" aria-hidden="true">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9.5" /><path d="M12 11v5.5M12 7.6v.1" /></svg>
    </span>
    <div class="load-error-text">
      <h2>{{ text.title }}</h2>
      <p>{{ text.desc }}</p>
    </div>
    <button type="button" class="load-error-btn" :disabled="busy" data-testid="load-error-retry" @click="$emit('retry')">{{ text.retry }}</button>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useLocalized } from '../composables/useLocalized';
import { statusText } from '../domain/site/statusStates';

defineProps({ busy: { type: Boolean, default: false } });
defineEmits(['retry']);

const { currentLang } = useLocalized();
const text = computed(() => statusText('loadError', currentLang.value));
</script>

<style scoped>
.load-error { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 24px; width: 100%; padding: 48px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; text-align: center; font-family: 'IBM Plex Sans Arabic', sans-serif; }
.load-error-icon { display: flex; align-items: center; justify-content: center; width: 80px; height: 80px; border-radius: 9999px; background: #f1f5f9; color: #000; }
.load-error-text { display: flex; flex-direction: column; gap: 8px; }
.load-error-text h2 { margin: 0; font-size: 20px; line-height: 30px; font-weight: 500; color: #000; }
.load-error-text p { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: #64748b; }
.load-error-btn { padding: 12px 24px; border: 0; border-radius: 8px; background: var(--color-brand-primary, #000); color: var(--color-brand-contrast, #fff); font: 700 14px/21px 'IBM Plex Sans Arabic', sans-serif; cursor: pointer; }
.load-error-btn:hover { background: var(--color-button-hover); }
.load-error-btn:active { background: var(--color-button-active); }
.load-error-btn:disabled { background: var(--color-disabled-bg); color: var(--color-disabled-text); cursor: not-allowed; }
.load-error-btn:focus-visible { outline: 3px solid var(--color-brand-ring, rgba(0, 0, 0, 0.35)); outline-offset: 2px; }
@media (max-width: 640px) {
  .load-error { padding: 32px 16px; gap: 18px; }
  .load-error-icon { width: 64px; height: 64px; }
  .load-error-text h2 { font-size: 18px; line-height: 27px; }
  .load-error-text p { font-size: 14px; line-height: 21px; }
}
</style>
