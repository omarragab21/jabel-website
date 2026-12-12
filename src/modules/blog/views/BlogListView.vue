<template>
  <div class="blog-page" :dir="isRtl ? 'rtl' : 'ltr'" data-testid="blog-list">
    <header class="blog-hero">
      <h1>{{ isRtl ? 'المدونة' : 'Blog' }}</h1>
      <p>{{ isRtl ? 'مقالات ونصائح عن الصحة والعناية من فريقنا.' : 'Articles and tips on health and care from our team.' }}</p>
    </header>

    <nav v-if="categories.length" class="blog-categories" :aria-label="isRtl ? 'التصنيفات' : 'Categories'" data-testid="blog-categories">
      <button type="button" class="blog-chip" :class="{ active: !categoryId }" :aria-pressed="!categoryId" @click="show({ category: '' })">{{ isRtl ? 'الكل' : 'All' }}</button>
      <button v-for="item in categories" :key="item.id" type="button" class="blog-chip" :class="{ active: categoryId === String(item.id) }" :aria-pressed="categoryId === String(item.id)" :data-testid="`blog-category-${item.id}`" @click="show({ category: item.id })">{{ item.name }}</button>
    </nav>

    <div v-if="!ready" class="blog-grid" aria-busy="true">
      <div v-for="n in 3" :key="n" class="blog-sk-card">
        <span class="sk-shimmer blog-sk-cover"></span>
        <span class="sk-shimmer blog-sk-line" style="width: 40%"></span>
        <span class="sk-shimmer blog-sk-line" style="width: 85%"></span>
        <span class="sk-shimmer blog-sk-line" style="width: 70%"></span>
      </div>
    </div>

    <div v-else-if="failed" class="blog-empty" data-testid="blog-error">
      <p>{{ isRtl ? 'تعذر تحميل المقالات.' : 'The articles could not be loaded.' }}</p>
      <button type="button" class="blog-chip" @click="load">{{ isRtl ? 'إعادة المحاولة' : 'Try again' }}</button>
    </div>

    <p v-else-if="!posts.length" class="blog-empty" data-testid="blog-empty">{{ isRtl ? 'لا توجد مقالات بعد.' : 'No articles yet.' }}</p>

    <div v-else class="blog-grid">
      <router-link v-for="post in posts" :key="post.id" :to="`/blog/${encodeURIComponent(post.slug)}`" class="blog-card" :data-testid="`blog-card-${post.slug}`">
        <div class="blog-card-cover">
          <img v-if="post.cover_image" :src="post.cover_image" :alt="post.cover_alt || post.title" loading="lazy" />
        </div>
        <div class="blog-card-body">
          <div class="blog-card-meta">
            <span>{{ formatPostDate(post.published_at, currentLang) }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ isRtl ? `${post.minutes} د قراءة` : `${post.minutes} min read` }}</span>
          </div>
          <span v-if="post.category" class="blog-card-category">{{ post.category.name }}</span>
          <h2 class="blog-card-title">{{ post.title }}</h2>
          <p class="blog-card-excerpt">{{ post.excerpt }}</p>
          <span class="blog-card-more">{{ isRtl ? 'اقرأ المقال ←' : 'Read article →' }}</span>
        </div>
      </router-link>
    </div>

    <nav v-if="ready && !failed && lastPage > 1" class="blog-pages" data-testid="blog-pages">
      <button type="button" class="blog-chip" :disabled="page <= 1" @click="show({ page: page - 1 })">{{ isRtl ? 'السابق' : 'Previous' }}</button>
      <span>{{ page }} / {{ lastPage }}</span>
      <button type="button" class="blog-chip" :disabled="page >= lastPage" data-testid="blog-next" @click="show({ page: page + 1 })">{{ isRtl ? 'التالي' : 'Next' }}</button>
    </nav>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLocalized } from '../../../composables/useLocalized';
import { useSEO } from '../../../composables/useSEO';
import { loadBlogCategories, loadBlogPosts, onBlogUpdated } from '../../../services/blogService';
import { formatPostDate } from '../../../domain/blog/blogPost';
import '../blog.css';

const route = useRoute();
const router = useRouter();
const { currentLang } = useLocalized();
const isRtl = computed(() => currentLang.value !== 'en');

const posts = ref([]);
const categories = ref([]);
const lastPage = ref(1);
const ready = ref(false);
const failed = ref(false);
// The category and page live in the address, so Back and shared links keep them.
const categoryId = computed(() => String(route.query.category || ''));
const page = computed(() => Math.max(1, Number(route.query.page) || 1));

useSEO({
  get title() { return isRtl.value ? 'المدونة' : 'Blog'; },
  get description() { return isRtl.value ? 'مقالات ونصائح عن الصحة والعناية.' : 'Articles and tips on health and care.'; },
});

let latest = 0;
const load = async () => {
  const run = latest += 1;
  failed.value = false;
  try {
    const result = await loadBlogPosts({ page: page.value, categoryId: categoryId.value });
    if (run !== latest) return;
    posts.value = result.posts;
    lastPage.value = result.lastPage;
  } catch (error) {
    if (run !== latest) return;
    failed.value = true;
    console.warn('Blog posts could not be loaded:', error?.message);
  } finally {
    if (run === latest) ready.value = true;
  }
};

const show = ({ category = categoryId.value, page: next = 1 }) => {
  router.push({ query: { ...(category ? { category: String(category) } : {}), ...(next > 1 ? { page: String(next) } : {}) } });
};

watch([categoryId, page], () => { if (route.path === '/blog') { ready.value = false; load(); } });
load();
loadBlogCategories().then((list) => { categories.value = list.filter((item) => item.posts_count > 0); }).catch(() => {});
// A post published a moment ago shows up as soon as the background refresh brings it.
onBeforeUnmount(onBlogUpdated(load));
</script>
