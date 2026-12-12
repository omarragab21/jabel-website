<template>
  <div class="blog-page" :dir="isRtl ? 'rtl' : 'ltr'" data-testid="blog-post">
    <article v-if="!ready" class="blog-post" aria-busy="true">
      <span class="sk-shimmer blog-sk-line" style="width: 70%; height: 30px; margin-inline: 0"></span>
      <span class="sk-shimmer blog-sk-cover" style="margin: 1.5rem 0; border-radius: 18px"></span>
      <span v-for="n in 6" :key="n" class="sk-shimmer blog-sk-line" :style="{ width: `${100 - (n % 3) * 12}%`, marginInline: 0 }"></span>
    </article>

    <div v-else-if="!post" class="blog-empty" data-testid="blog-not-found">
      <p>{{ isRtl ? 'هذا المقال غير موجود أو لم يعد متاحًا.' : 'This article does not exist or is no longer available.' }}</p>
      <router-link to="/blog" class="blog-back">{{ isRtl ? 'كل المقالات' : 'All articles' }}</router-link>
    </div>

    <article v-else class="blog-post">
      <router-link to="/blog" class="blog-back">{{ isRtl ? '→ المدونة' : '← Blog' }}</router-link>
      <h1 class="blog-post-title" data-testid="blog-post-title">{{ post.title }}</h1>
      <div class="blog-post-meta">
        <span>{{ formatPostDate(post.published_at, currentLang) }}</span>
        <span aria-hidden="true">·</span>
        <span>{{ isRtl ? `${post.minutes} د قراءة` : `${post.minutes} min read` }}</span>
      </div>
      <div v-if="post.cover_image" class="blog-post-cover">
        <img :src="post.cover_image" :alt="post.cover_alt || post.title" />
      </div>

      <!-- The body is the HTML written in the dashboard, cleaned again here (allowlist) before it is rendered. -->
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div class="blog-content" dir="auto" data-testid="blog-content" v-html="safeHtml"></div>

      <section v-if="related.length" class="blog-related">
        <h2>{{ isRtl ? 'مقالات أخرى' : 'More articles' }}</h2>
        <div class="blog-grid">
          <router-link v-for="item in related" :key="item.id" :to="`/blog/${encodeURIComponent(item.slug)}`" class="blog-card">
            <div class="blog-card-cover"><img v-if="item.cover_image" :src="item.cover_image" :alt="item.title" loading="lazy" /></div>
            <div class="blog-card-body">
              <div class="blog-card-meta">{{ formatPostDate(item.published_at, currentLang) }}</div>
              <h3 class="blog-card-title">{{ item.title }}</h3>
            </div>
          </router-link>
        </div>
      </section>
    </article>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useLocalized } from '../../../composables/useLocalized';
import { useSEO } from '../../../composables/useSEO';
import { loadBlogPost, loadBlogPosts, onBlogUpdated } from '../../../services/blogService';
import { formatPostDate } from '../../../domain/blog/blogPost';
import { cleanBlogHtml } from '../../../domain/blog/blogHtml';
import '../blog.css';

const route = useRoute();
const { currentLang } = useLocalized();
const isRtl = computed(() => currentLang.value !== 'en');

const post = ref(null);
const related = ref([]);
const ready = ref(false);
const slug = computed(() => String(route.params.slug || ''));
const safeHtml = computed(() => cleanBlogHtml(post.value?.content || ''));

useSEO({
  get title() { return post.value?.meta_title || post.value?.title || (isRtl.value ? 'المدونة' : 'Blog'); },
  get description() { return post.value?.meta_description || post.value?.excerpt || ''; },
  get image() { return post.value?.cover_image || undefined; },
  get schema() {
    if (!post.value) return undefined;
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.value.title,
      description: post.value.excerpt,
      image: post.value.cover_image || undefined,
      datePublished: post.value.published_at || undefined,
      inLanguage: currentLang.value,
    };
  },
});

// Other articles: from the same category when it has any, otherwise the newest.
const loadRelated = async (current) => {
  try {
    const others = async (categoryId) => (await loadBlogPosts({ categoryId, perPage: 4 })).posts.filter((item) => item.id !== current.id);
    let list = current.category ? await others(current.category.id) : [];
    if (!list.length) list = await others('');
    if (post.value?.id === current.id) related.value = list.slice(0, 3);
  } catch {
    related.value = [];
  }
};

const load = async () => {
  const wanted = slug.value;
  try {
    const found = await loadBlogPost(wanted);
    if (wanted !== slug.value) return;
    post.value = found;
    if (found) loadRelated(found);
  } catch (error) {
    if (wanted === slug.value) post.value = null;
    console.warn('Blog post could not be loaded:', error?.message);
  } finally {
    if (wanted === slug.value) ready.value = true;
  }
};
watch(slug, () => {
  if (!route.path.startsWith('/blog/')) return;
  ready.value = false;
  related.value = [];
  window.scrollTo?.({ top: 0 });
  load();
});
load();
// An edit saved a moment ago shows up as soon as the background refresh brings it.
onBeforeUnmount(onBlogUpdated(load));
</script>
