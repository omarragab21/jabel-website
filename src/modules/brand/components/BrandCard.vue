<template>
  <router-link :to="brand.link" class="brand-card" :class="{ 'brand-card--wide': wide }" data-testid="brand-card" :aria-label="brand.name">
    <span class="brand-card-logo">
      <img v-if="brand.logo && !logoFailed" :src="brand.logo" :alt="brand.name" loading="lazy" decoding="async" @error="logoFailed = true" />
      <span v-else class="brand-card-initial" aria-hidden="true">{{ initial }}</span>
    </span>
    <span class="brand-card-name" dir="auto">{{ brand.name }}</span>
    <span v-if="wide && brand.description" class="brand-card-desc" dir="auto" data-testid="brand-card-desc">{{ brand.description }}</span>
    <span v-if="showCount && brand.productsCount > 0" class="brand-card-count" dir="auto">{{ brand.countText }}</span>
  </router-link>
</template>

<script setup>
import { computed, ref, watch } from 'vue';

const props = defineProps({
  brand: { type: Object, required: true },
  showCount: { type: Boolean, default: true },
  wide: { type: Boolean, default: false },
});

const logoFailed = ref(false);
watch(() => props.brand.logo, () => { logoFailed.value = false; });
const initial = computed(() => (props.brand.name || '?').trim().charAt(0).toUpperCase());
</script>
