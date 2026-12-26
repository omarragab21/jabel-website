<template>
  <NotFoundView v-if="ready && !page.shown" />
  <div v-else class="blog-page careers-page" :dir="isRtl ? 'rtl' : 'ltr'" data-testid="careers-page">
    <template v-if="ready">
      <header class="blog-hero">
        <h1>{{ page.title }}</h1>
      </header>
      <div class="careers-body" :class="{ 'is-solo': !page.image }">
        <div>
          <p v-for="(line, i) in page.paragraphs" :key="i" class="careers-text">{{ line }}</p>
          <section class="careers-apply">
            <h2>{{ isRtl ? 'قدّم الآن' : 'Apply now' }}</h2>
            <p>{{ isRtl ? 'أرسل سيرتك الذاتية على البريد الإلكتروني:' : 'Send your CV to this email:' }}</p>
            <a :href="`mailto:${page.email}`" class="careers-email" dir="ltr" data-testid="careers-email">{{ page.email }}</a>
          </section>
        </div>
        <img v-if="page.image" :src="page.image" :alt="page.title" class="careers-image" />
      </div>
    </template>
    <div v-else aria-busy="true" role="status">
      <span v-for="n in 5" :key="n" class="sk-shimmer blog-sk-line" :style="{ width: `${100 - n * 9}%`, marginInline: 0 }"></span>
    </div>
  </div>
</template>

<script setup>
// «الوظائف»: written in the dashboard (Settings > Careers).
import { computed, onMounted, ref } from 'vue';
import { useLocalized } from '../../../composables/useLocalized';
import { useSettings } from '../../../composables/useSettings';
import { useSEO } from '../../../composables/useSEO';
import { careersPage } from '../../../domain/site/careers.js';
import NotFoundView from '../../../views/NotFoundView.vue';
import '../../blog/blog.css';

const { currentLang } = useLocalized();
const { settings, fetchSettings } = useSettings();
const isRtl = computed(() => currentLang.value !== 'en');
const page = computed(() => careersPage(settings.value, currentLang.value));
const loaded = ref(false);
const ready = computed(() => loaded.value || page.value.shown);

useSEO({
  get title() { return page.value.title || (isRtl.value ? 'الوظائف' : 'Careers'); },
  get description() { return page.value.paragraphs[0] || ''; },
});

onMounted(async () => {
  try { await fetchSettings(); } finally { loaded.value = true; }
});
</script>

<style scoped>
.careers-page .blog-hero h1 { overflow-wrap: anywhere; }
.careers-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 480px); gap: 3rem; align-items: start; }
.careers-body.is-solo { grid-template-columns: minmax(0, 760px); justify-content: center; }
.careers-text { margin: 0 0 1rem; line-height: 1.9; color: var(--color-text-tertiary, #4b5563); overflow-wrap: anywhere; }
.careers-apply { margin-top: 1.5rem; padding: 1.5rem; border: 1px solid var(--border-color, #e5e7eb); border-radius: 16px; background: #f8fafc; }
.careers-apply h2 { margin: 0; font-size: 1.15rem; font-weight: 800; }
.careers-apply p { margin: 0.5rem 0; color: var(--color-text-secondary, #64748b); }
.careers-email { font-weight: 700; color: var(--color-text-primary, #111827); text-decoration: underline; text-underline-offset: 3px; overflow-wrap: anywhere; }
.careers-image { display: block; width: 100%; aspect-ratio: 7 / 6; object-fit: cover; border-radius: 16px; }
@media (max-width: 900px) {
  .careers-body, .careers-body.is-solo { grid-template-columns: minmax(0, 1fr); gap: 2rem; }
  .careers-image { order: -1; aspect-ratio: 16 / 10; }
}
</style>
