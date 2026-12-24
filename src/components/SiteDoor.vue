<script setup>
// The retry page for when the API cannot be reached and the site's status was never known. Nothing of the site itself is
// behind it (App.vue).
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({ busy: { type: Boolean, default: false } });
defineEmits(['retry']);
const { locale } = useI18n();
const copy = computed(() => (locale.value === 'en'
  ? { title: 'We could not reach the store', message: 'Check your internet connection and try again.', retry: 'Try again', retrying: 'Trying…' }
  : { title: 'تعذّر الاتصال بالمتجر', message: 'تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.', retry: 'إعادة المحاولة', retrying: 'جارٍ المحاولة…' }));
</script>

<template>
  <main class="site-door" :dir="locale === 'en' ? 'ltr' : 'rtl'" data-testid="site-door">
    <img src="/brand/jabel-logo.png" alt="Jabel" />
    <h1>{{ copy.title }}</h1>
    <p>{{ copy.message }}</p>
    <button type="button" :disabled="props.busy" data-testid="site-door-retry" @click="$emit('retry')">{{ props.busy ? copy.retrying : copy.retry }}</button>
  </main>
</template>

<style scoped>
.site-door { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 24px; box-sizing: border-box; background: #fff; color: #111827; text-align: center; font-family: 'IBM Plex Sans Arabic', system-ui, sans-serif; }
.site-door img { max-width: 170px; max-height: 64px; object-fit: contain; }
.site-door h1 { margin: 12px 0 0; font-size: 1.35rem; }
.site-door p { margin: 0; color: #4b5563; }
.site-door button { margin-top: 8px; min-height: 44px; padding: 0 24px; border: 0; border-radius: 8px; background: var(--primary, #267b00); color: var(--color-brand-contrast, #fff); font: inherit; font-weight: 600; cursor: pointer; }
.site-door button:disabled { opacity: 0.6; cursor: default; }
</style>
