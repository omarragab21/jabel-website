<template>
  <section class="not-found" :dir="locale === 'ar' ? 'rtl' : 'ltr'">
    <div class="not-found-icon">
      <span class="not-found-glyph" aria-hidden="true"></span>
    </div>
    <div class="not-found-text">
      <h1>{{ t('common.not_found_title') }}</h1>
      <p>{{ t('common.not_found_desc') }}</p>
    </div>
    <div class="not-found-actions">
      <router-link to="/" class="btn-primary">{{ t('common.back_home') }}</router-link>
      <router-link to="/products" class="btn-secondary">{{ t('common.explore_products') }}</router-link>
    </div>
  </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n';

const { t, locale } = useI18n();
</script>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 40px;
  padding: 120px 64px;
  background: var(--color-background-secondary, #f8fafc);
  text-align: center;
}

.not-found-icon {
  display: grid;
  place-items: center;
  width: 80px;
  height: 80px;
  border: 1px solid var(--color-border-default, #e2e8f0);
  border-radius: 9999px;
  background: var(--color-surface-primary, #fff);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.03);
}

/* The warning triangle, drawn in the brand colour through a mask of the svg */
.not-found-glyph {
  display: block;
  width: 36px;
  height: 34px;
  background-color: var(--color-brand-primary, #000000);
  -webkit-mask: url('../assets/icons/alert-01.svg') center / contain no-repeat;
  mask: url('../assets/icons/alert-01.svg') center / contain no-repeat;
}

.not-found-text {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  max-width: 640px;
}

.not-found-text h1 {
  margin: 0;
  font-size: 48px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--color-text-primary, #000);
}

.not-found-text p {
  margin: 0;
  font-size: 18px;
  line-height: 1.6;
  color: var(--color-text-secondary, #64748b);
}

.not-found-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px;
}

.btn-primary,
.btn-secondary {
  padding: 16px 32px;
  border: 1px solid var(--color-brand-primary, #000);
  border-radius: 6px;
  font-size: 16px;
  font-weight: 700;
  text-decoration: none;
  transition: opacity 0.2s ease, background-color 0.2s ease;
}

.btn-primary {
  background: var(--color-brand-primary, #000);
  color: var(--color-brand-contrast, #ffffff);
}

.btn-primary:disabled,
.btn-primary:disabled:hover,
.btn-primary:disabled:active {
  background: var(--color-disabled-bg);
  border-color: var(--color-disabled-bg);
  color: var(--color-disabled-text);
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.btn-secondary {
  background: transparent;
  color: #000;
}

.btn-primary:hover { opacity: 0.85; }
.btn-secondary:hover { background: color-mix(in srgb, var(--color-brand-primary, #000) 8%, transparent); }

@media (max-width: 768px) {
  .not-found { gap: 28px; padding: 64px 24px; }
  .not-found-text h1 { font-size: 32px; }
  .not-found-text p { font-size: 16px; }
}
</style>
