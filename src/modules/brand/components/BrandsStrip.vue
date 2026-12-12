<template>
  <section v-if="brandsLoading || displayBrands.length" class="home-section brands-section container" data-testid="brands-strip" :dir="locale === 'ar' ? 'rtl' : 'ltr'">
    <div class="section-header-flex">
      <h2 class="section-title">{{ title || (locale === 'ar' ? 'تسوق حسب العلامة التجارية' : 'Shop by brand') }}</h2>
      <router-link to="/brands" class="brands-all-link" data-testid="brands-all-link">{{ locale === 'ar' ? 'كل العلامات' : 'All brands' }}</router-link>
    </div>
    <div class="brands-slider">
      <template v-if="brandsLoading">
        <span v-for="n in 6" :key="`sk-${n}`" class="sk-shimmer brand-skeleton" aria-hidden="true"></span>
      </template>
      <template v-else>
        <BrandCard v-for="brand in displayBrands" :key="brand.id" :brand="brand" />
      </template>
    </div>
  </section>
</template>

<script setup>
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import BrandCard from './BrandCard.vue';
import { useBrands } from '../composables/useBrands';
import { useApiUpdates } from '../../../composables/useApiUpdates';

defineProps({ title: { type: String, default: '' } });
const { locale } = useI18n();
const { displayBrands, brandsLoading, fetchBrands } = useBrands({ featuredOnly: true });

onMounted(() => fetchBrands());
// A newer copy from the background refresh updates the strip quietly.
useApiUpdates(['/v1/website/brands'], () => fetchBrands({ refresh: true }));
</script>
