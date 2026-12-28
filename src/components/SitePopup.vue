<template>
  <Teleport to="body">
    <Transition name="site-popup">
      <div v-if="open && popup" class="site-popup" :dir="locale === 'en' ? 'ltr' : 'rtl'" @click.self="close">
        <div
          ref="dialog"
          class="site-popup__dialog"
          :class="{ 'is-plain': !popup.image || imageBroken }"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="popup.title ? 'site-popup-title' : undefined"
          :aria-label="popup.title ? undefined : popup.text.slice(0, 80) || popup.buttons[0]?.label || t('common.close')"
          tabindex="-1"
          data-testid="site-popup"
        >
          <button type="button" class="site-popup__close" :aria-label="t('common.close')" data-testid="popup-close" @click="close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
          <div class="site-popup__scroll">
            <img v-if="popup.image && !imageBroken" class="site-popup__image" :src="popup.image" :alt="popup.title" @error="imageBroken = true" />
            <div v-if="popup.title || popup.text || popup.buttons.length" class="site-popup__body">
              <h2 v-if="popup.title" id="site-popup-title" class="site-popup__title">{{ popup.title }}</h2>
              <p v-if="popup.text" class="site-popup__text">{{ popup.text }}</p>
              <div v-if="popup.buttons.length" class="site-popup__actions">
                <component
                  :is="button.to ? 'router-link' : 'a'"
                  v-for="(button, index) in buttons"
                  :key="index"
                  class="site-popup__button"
                  :class="{ 'is-outline': index }"
                  v-bind="button.to ? { to: button.to } : { href: button.href, target: button.newTab ? '_blank' : undefined, rel: 'noopener noreferrer' }"
                  @click="close"
                >
                  {{ button.label }}
                </component>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
// The entry popup. It decides once, when the visitor arrives: browsing on or switching the language never
// opens it again. Mounted by App.vue only while the site is live, above any theme.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSettings } from '../composables/useSettings';
import { useI18n } from 'vue-i18n';
import { toPopup } from '../domain/site/popup';
import { resolveLink } from '../utils/externalLink';

const SEEN_KEY = 'site.popup.seen';
const DAY_MS = 24 * 60 * 60 * 1000;
const DELAY_MS = 600;
// Never in the way of paying.
const QUIET_PAGES = /^\/(checkout|payment|invoice)(\/|$)/;

const { t, locale } = useI18n();
const { settings, fetchSettings } = useSettings();
const route = useRoute();
const router = useRouter();

const open = ref(false);
const imageBroken = ref(false);
const dialog = ref(null);
const popup = computed(() => toPopup(settings.value?.site_popup, locale.value === 'en' ? 'en' : 'ar'));
const buttons = computed(() => (popup.value?.buttons || []).map(({ label, link }) => {
  if (/^(mailto|tel):/i.test(link)) return { label, href: link };
  const { external, href } = resolveLink(link, '/');
  return external ? { label, href, newTab: true } : { label, to: href };
}));

let returnFocus = null;
let timer = null;
let unmounted = false;

const storage = (frequency) => (frequency === 'day' ? localStorage : sessionStorage);
const wasSeen = ({ frequency, version }) => {
  if (frequency === 'always') return false;
  try {
    const [seen, at] = (storage(frequency).getItem(SEEN_KEY) || '').split(':');
    return seen === version && (frequency === 'session' || Date.now() - Number(at) < DAY_MS);
  } catch {
    return false;
  }
};
const remember = ({ frequency, version }) => {
  try {
    storage(frequency).setItem(SEEN_KEY, `${version}:${Date.now()}`);
  } catch {
    // Storage disabled: the popup shows again on the next visit.
  }
};

// Escape closes; Tab stays inside the window while it is open.
const onKey = (event) => {
  if (event.key === 'Escape') { close(); return; }
  if (event.key !== 'Tab' || !dialog.value) return;
  const stops = [...dialog.value.querySelectorAll('a[href], button:not([disabled])')];
  const first = stops[0];
  const last = stops[stops.length - 1];
  const inside = dialog.value.contains(document.activeElement) && document.activeElement !== dialog.value;
  if (event.shiftKey && (!inside || document.activeElement === first)) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
    event.preventDefault();
    first?.focus();
  }
};

async function show() {
  if (!popup.value || wasSeen(popup.value) || QUIET_PAGES.test(route.path)) return;
  returnFocus = document.activeElement;
  open.value = true;
  remember(popup.value);
  document.body.style.overflow = 'hidden';
  window.addEventListener('keydown', onKey);
  await nextTick();
  dialog.value?.focus();
}

function close() {
  if (!open.value) return;
  open.value = false;
  document.body.style.overflow = '';
  window.removeEventListener('keydown', onKey);
  returnFocus?.focus?.();
}

onMounted(async () => {
  await router.isReady();
  // The fresh settings decide, not the copy cached from an earlier visit.
  await fetchSettings().catch(() => {});
  if (!unmounted) timer = setTimeout(show, DELAY_MS);
});
// A button that leads to another page of the store closes the window on the way; a language with nothing to show too.
watch(() => route.path, close);
watch(popup, (value) => { if (!value) close(); });
onBeforeUnmount(() => {
  unmounted = true;
  clearTimeout(timer);
  close();
});
</script>

<style scoped>
.site-popup {
  position: fixed;
  inset: 0;
  z-index: 100100;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.7);
}
.site-popup__dialog {
  position: relative;
  width: 100%;
  max-width: 560px;
  background: #fff;
  color: #111827;
  border-radius: 16px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
  outline: none;
}
/* The × stays put while a long popup scrolls under it. */
.site-popup__scroll {
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
}
.site-popup__close {
  position: absolute;
  top: 12px;
  inset-inline-end: 12px;
  z-index: 1;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fff;
  color: #111827;
  cursor: pointer;
}
.site-popup__image {
  display: block;
  width: 100%;
  max-height: 50vh;
  object-fit: cover;
}
.site-popup__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 32px;
  overflow-wrap: anywhere;
}
/* Without a picture the × needs its own room above the text; the bottom matches it. */
.site-popup__dialog.is-plain .site-popup__body {
  padding-block: 72px;
}
.site-popup__title {
  margin: 0;
  font-size: 1.5rem;
  line-height: 1.4;
}
.site-popup__text {
  margin: 0;
  color: #4b5563;
  line-height: 1.7;
  white-space: pre-line;
}
.site-popup__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.site-popup__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 10px 24px;
  border: 1px solid var(--color-brand-primary);
  border-radius: 10px;
  background: var(--color-brand-primary);
  color: var(--color-brand-contrast);
  font-weight: 700;
  text-align: center;
  text-decoration: none;
}
.site-popup__button.is-outline {
  background: #fff;
  color: #111827;
}
.site-popup-enter-active,
.site-popup-leave-active {
  transition: opacity 0.25s ease;
}
.site-popup-enter-from,
.site-popup-leave-to {
  opacity: 0;
}
@media (max-width: 640px) {
  .site-popup__body { padding: 24px; }
  .site-popup__dialog.is-plain .site-popup__body { padding-block: 68px; }
  .site-popup__button { flex: 1 1 100%; }
}
</style>
