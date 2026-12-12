<template>
  <div class="products-page" :dir="locale === 'ar' ? 'rtl' : 'ltr'" data-testid="brands-page">
  <div class="container brands-page">
    <nav class="breadcrumb-flow" :aria-label="$t('common.breadcrumb')">
      <router-link to="/" class="crumb-link">{{ locale === 'ar' ? 'الرئيسية' : 'Home' }}</router-link>
      <span class="crumb-separator" aria-hidden="true"><svg class="crumb-arrow-svg" width="4" height="7" viewBox="0 0 4 7" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3.59736 0.676858C3.51667 0.737802 3.2758 0.919755 3.13694 1.02812C2.85884 1.24516 2.48929 1.54171 2.12085 1.86161C1.75054 2.18313 1.38989 2.52089 1.12477 2.82095C0.991829 2.9714 0.890812 3.10357 0.825063 3.21264C0.763226 3.31521 0.750367 3.3758 0.750367 3.3758C0.750367 3.3758 0.763227 3.43462 0.825061 3.53719C0.890809 3.64625 0.991825 3.77842 1.12477 3.92888C1.38989 4.22893 1.75054 4.56669 2.12085 4.88821C2.4893 5.20811 2.85885 5.50467 3.13696 5.7217C3.27582 5.83007 3.51635 6.01177 3.59704 6.07271C3.7638 6.19553 3.79977 6.43053 3.67695 6.59729C3.55413 6.76405 3.31938 6.79968 3.15262 6.67686L3.15135 6.6759C3.06672 6.61198 2.81722 6.42353 2.67554 6.31296C2.39115 6.09103 2.0107 5.78581 1.62914 5.45453C1.24946 5.12487 0.860106 4.76204 0.562729 4.42548C0.41442 4.25763 0.281061 4.08748 0.182748 3.9244C0.0906402 3.77161 0 3.57816 0 3.37491C0 3.17165 0.0906433 2.97821 0.182751 2.82542C0.281064 2.66234 0.414422 2.49219 0.56273 2.32434C0.860105 1.98779 1.24945 1.62495 1.62914 1.29529C2.01068 0.964013 2.39113 0.658798 2.67552 0.436859C2.8173 0.326216 3.06681 0.137753 3.15127 0.0739647L3.15236 0.0731398C3.31912 -0.0496775 3.55411 -0.0142297 3.67692 0.152531C3.79974 0.319286 3.7641 0.554038 3.59736 0.676858Z" fill="#000000"/>
          </svg></span>
      <span class="crumb-current">{{ locale === 'ar' ? 'العلامات التجارية' : 'Brands' }}</span>
    </nav>

    <div class="mockup-title-row">
      <h1 class="mockup-page-title">{{ locale === 'ar' ? 'العلامات التجارية' : 'Brands' }}</h1>
      <span v-if="!brandsLoading && !brandsFailed" class="mockup-count-badge" data-testid="brands-count">({{ shownBrands.length }})</span>
    </div>
    <input v-if="displayBrands.length > 8" v-model="query" type="search" class="brands-search" data-testid="brands-search" :placeholder="locale === 'ar' ? 'ابحث عن علامة...' : 'Search brands...'" />

    <div v-if="brandsLoading" class="brands-grid" role="status" aria-busy="true">
      <span v-for="n in 8" :key="`sk-${n}`" class="sk-shimmer brand-skeleton" style="width:auto" aria-hidden="true"></span>
    </div>
    <div v-else-if="brandsFailed" class="brands-state" data-testid="brands-error">
      <p>{{ locale === 'ar' ? 'تعذر تحميل العلامات التجارية.' : 'Could not load the brands.' }}</p>
      <button type="button" @click="fetchBrands()">{{ locale === 'ar' ? 'إعادة المحاولة' : 'Try again' }}</button>
    </div>
    <div v-else-if="!displayBrands.length" class="brands-state" data-testid="brands-empty">
      <p>{{ locale === 'ar' ? 'لا توجد علامات تجارية حاليًا.' : 'There are no brands yet.' }}</p>
      <router-link to="/products">{{ locale === 'ar' ? 'تصفح كل المنتجات' : 'Browse all products' }}</router-link>
    </div>
    <div v-else-if="!shownBrands.length" class="brands-state" data-testid="brands-no-match">
      <p>{{ locale === 'ar' ? 'لا توجد علامة بهذا الاسم.' : 'No brand matches your search.' }}</p>
    </div>
    <div v-else class="brands-grid" data-testid="brands-grid">
      <BrandCard v-for="brand in shownBrands" :key="brand.id" :brand="brand" wide />
    </div>
  </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import '../../product/styles/products.css';
import { useI18n } from 'vue-i18n';
import BrandCard from '../components/BrandCard.vue';
import { useBrands } from '../composables/useBrands';
import { useSEO } from '../../../composables/useSEO';
import { useApiUpdates } from '../../../composables/useApiUpdates';

const { locale } = useI18n();
useSEO({
  title: 'العلامات التجارية',
  description: 'تسوقوا حسب العلامة التجارية من صيدليات الجبل. منتجات أصلية ومرخصة وتوصيل سريع.',
  keywords: 'العلامات التجارية, ماركات, صيدليات الجبل, Dr. Jable',
});

const query = ref('');
const { displayBrands, brandsLoading, brandsFailed, fetchBrands } = useBrands();
const shownBrands = computed(() => {
  const q = query.value.trim().toLowerCase();
  return q ? displayBrands.value.filter((brand) => brand.name.toLowerCase().includes(q)) : displayBrands.value;
});

onMounted(() => fetchBrands());
useApiUpdates(['/v1/website/brands', '/v1/website/products'], () => fetchBrands({ refresh: true }));
</script>
