<template>
  <div class="blog-page" :dir="isRtl ? 'rtl' : 'ltr'" data-testid="blog-list">
    <header class="blog-hero">
      <h1>{{ isRtl ? 'المدونة' : 'Blog' }}</h1>
      <p>{{ isRtl ? 'مقالات ونصائح عن الصحة والعناية من فريقنا.' : 'Articles and tips on health and care from our team.' }}</p>
    </header>

    <div v-if="!ready" class="blog-grid" aria-busy="true">
      <div v-for="n in 3" :key="n" class="blog-sk-card">
        <span class="sk-shimmer blog-sk-cover"></span>
        <span class="sk-shimmer blog-sk-line" style="width: 40%"></span>
        <span class="sk-shimmer blog-sk-line" style="width: 85%"></span>
        <span class="sk-shimmer blog-sk-line" style="width: 70%"></span>
      </div>
    </div>

    <p v-else-if="!posts.length" class="blog-empty" data-testid="blog-empty">{{ isRtl ? 'لا توجد مقالات بعد.' : 'No articles yet.' }}</p>

    <div v-else class="blog-grid">
      <router-link v-for="post in posts" :key="post.id" :to="`/blog/${encodeURIComponent(post.slug)}`" class="blog-card" :data-testid="`blog-card-${post.slug}`">
        <div class="blog-card-cover">
          <img v-if="post.cover_image" :src="post.cover_image" :alt="post.title" loading="lazy" />
        </div>
        <div class="blog-card-body">
          <div class="blog-card-meta">
            <span>{{ formatPostDate(post.published_at, currentLang) }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ isRtl ? `${post.minutes} د قراءة` : `${post.minutes} min read` }}</span>
          </div>
          <h2 class="blog-card-title">{{ post.title }}</h2>
          <p class="blog-card-excerpt">{{ post.excerpt }}</p>
          <span class="blog-card-more">{{ isRtl ? 'اقرأ المقال ←' : 'Read article →' }}</span>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useLocalized } from '../../../composables/useLocalized';
import { useSEO } from '../../../composables/useSEO';
import { loadBlogPosts, onBlogUpdated, peekBlogPosts } from '../../../services/blogService';
import { formatPostDate, localizePost } from '../../../domain/blog/blogPost';
import '../blog.css';

const { currentLang } = useLocalized();
const isRtl = computed(() => currentLang.value !== 'en');

const cached = peekBlogPosts();
const raw = ref(cached || []);
const ready = ref(Boolean(cached));
const posts = computed(() => raw.value.map((post) => localizePost(post, currentLang.value)));

useSEO({
  get title() { return isRtl.value ? 'المدونة' : 'Blog'; },
  get description() { return isRtl.value ? 'مقالات ونصائح عن الصحة والعناية.' : 'Articles and tips on health and care.'; },
});

const load = async () => {
  try {
    raw.value = await loadBlogPosts();
  } catch (error) {
    console.warn('Blog posts could not be loaded:', error?.message);
  } finally {
    ready.value = true;
  }
};
onMounted(load);
// A post published a moment ago shows up as soon as the background refresh brings it.
onBeforeUnmount(onBlogUpdated(load));
</script>
