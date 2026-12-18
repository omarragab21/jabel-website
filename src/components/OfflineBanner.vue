<template>
  <!-- QA V4 2026-12-18 (item 26): the store says when the connection is lost, and offers to reload what failed once it is back. -->
  <transition name="offline-slide">
    <div v-if="state" class="offline-banner" :class="state" role="status" aria-live="polite" data-testid="offline-banner">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <template v-if="state === 'offline'"><path d="M2 8.8a15 15 0 0 1 4.2-2.6M9.9 4.3A15 15 0 0 1 22 8.8M5 12.9a10 10 0 0 1 4.3-2.3M15.7 11A10 10 0 0 1 19 12.9M8.5 16.4a5 5 0 0 1 7 0"/><path d="M12 20h.01"/><path d="m2 2 20 20"/></template>
        <template v-else><path d="M2 8.8a15 15 0 0 1 20 0M5 12.9a10 10 0 0 1 14 0M8.5 16.4a5 5 0 0 1 7 0"/><path d="M12 20h.01"/></template>
      </svg>
      <span>{{ state === 'offline' ? text.offline : text.back }}</span>
      <button v-if="state === 'online'" type="button" data-testid="offline-reload" @click="reload">{{ text.reload }}</button>
      <button v-if="state === 'online'" type="button" class="close" :aria-label="text.close" @click="state = ''">×</button>
    </div>
  </transition>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { locale } = useI18n();
const state = ref(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : '');
let hideTimer = null;

const text = computed(() => (locale.value === 'en'
  ? { offline: 'No internet connection. Some content may not load.', back: 'You are back online.', reload: 'Reload page', close: 'Close' }
  : { offline: 'لا يوجد اتصال بالإنترنت. قد لا يظهر بعض المحتوى.', back: 'عاد الاتصال بالإنترنت.', reload: 'تحديث الصفحة', close: 'إغلاق' }));

const goOffline = () => {
  clearTimeout(hideTimer);
  state.value = 'offline';
};
const goOnline = () => {
  if (state.value !== 'offline') return;
  state.value = 'online';
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { if (state.value === 'online') state.value = ''; }, 8000);
};
const reload = () => window.location.reload();

onMounted(() => {
  window.addEventListener('offline', goOffline);
  window.addEventListener('online', goOnline);
});
onUnmounted(() => {
  clearTimeout(hideTimer);
  window.removeEventListener('offline', goOffline);
  window.removeEventListener('online', goOnline);
});
</script>

<style scoped>
.offline-banner {
  position: fixed;
  inset-inline: 16px;
  bottom: 16px;
  z-index: 10000;
  max-width: 560px;
  margin-inline: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: #1f2937;
  color: #fff;
  font: 500 14px/1.5 'IBM Plex Sans Arabic', sans-serif;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.18);
}
.offline-banner.online { background: #065f46; }
.offline-banner svg { flex: none; }
.offline-banner span { flex: 1; }
.offline-banner button {
  flex: none;
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 8px;
  background: transparent;
  color: #fff;
  font: 700 13px 'IBM Plex Sans Arabic', sans-serif;
  cursor: pointer;
}
.offline-banner button.close { min-width: 36px; padding: 0; border: 0; font-size: 20px; }
.offline-slide-enter-active, .offline-slide-leave-active { transition: transform 0.25s ease, opacity 0.25s ease; }
.offline-slide-enter-from, .offline-slide-leave-to { transform: translateY(20px); opacity: 0; }
@media (prefers-reduced-motion: reduce) { .offline-slide-enter-active, .offline-slide-leave-active { transition: none; } }
</style>
