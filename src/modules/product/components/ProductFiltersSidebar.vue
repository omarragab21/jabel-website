<template>
  <FilterSheet
    :open="open"
    :title="currentLang === 'ar' ? 'تصفية النتائج' : 'Filter Results'"
    :lang="currentLang"
    :active-count="activeCount"
    :results-count="resultsCount"
    :loading="resultsLoading"
    @close="emit('close')"
    @reset="emit('reset')"
  >
          <div class="sidebar-card">
            <!-- Sidebar Header -->
            <div class="sidebar-header">
              <span class="sidebar-title">{{ currentLang === 'ar' ? 'تصفية النتائج' : 'Filter Results' }}</span>
              <svg class="sidebar-funnel-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
              </svg>
            </div>

            <div class="sidebar-divider"></div>

            <!-- Categories Radio List -->
            <div class="sidebar-radio-list">
              <!-- Categories shimmer while /categories loads -->
              <template v-if="loading">
                <div v-for="n in 6" :key="`sk-${n}`" class="sk-sidebar-row" role="status" aria-busy="true">
                  <span class="sk-shimmer sk-line" :style="{ width: `${48 + (n % 3) * 14}%` }"></span>
                  <span class="sk-shimmer sk-line" style="width: 28px"></span>
                </div>
              </template>
              <template v-else>
              <!-- All categories option -->
              <label class="sidebar-radio-item" :class="{ active: selectedCategory === null }" @click="selectCategory(null)">
                <div class="radio-main-col">
                  <span class="custom-radio" :class="{ checked: selectedCategory === null }">
                    <span class="radio-inner-dot" v-if="selectedCategory === null"></span>
                  </span>
                  <span class="radio-title">{{ currentLang === 'ar' ? 'كافة التصنيفات' : 'All Categories' }}</span>
                </div>
                <span class="radio-counter">({{ totalAllCount }})</span>
              </label>

              <!-- Dynamic Categories from Database -->
              <label 
                v-for="cat in categories" 
                :key="cat.id" 
                class="sidebar-radio-item" 
                :class="{ active: selectedCategory === cat.id, 'is-sub': cat.depth === 1 }"
                @click="selectCategory(cat.id)"
              >
                <div class="radio-main-col">
                  <span class="custom-radio" :class="{ checked: selectedCategory === cat.id }">
                    <span class="radio-inner-dot" v-if="selectedCategory === cat.id"></span>
                  </span>
                  <span class="radio-title">{{ localized(cat, 'name') }}</span>
                </div>
                <span class="radio-counter">({{ cat.products_count ?? 0 }})</span>
              </label>
              </template>
            </div>

            <!-- Brands: shown when the store has any -->
            <template v-if="brands.length">
              <div class="sidebar-divider"></div>
              <div class="sidebar-section-heading">{{ currentLang === 'ar' ? 'العلامة التجارية' : 'Brand' }}</div>
              <div class="sidebar-radio-list" data-testid="brand-filter">
                <label class="sidebar-radio-item" :class="{ active: selectedBrand === null }" data-testid="brand-filter-all" @click="selectBrand(null)">
                  <div class="radio-main-col">
                    <span class="custom-radio" :class="{ checked: selectedBrand === null }"><span class="radio-inner-dot" v-if="selectedBrand === null"></span></span>
                    <span class="radio-title">{{ currentLang === 'ar' ? 'كل العلامات' : 'All brands' }}</span>
                  </div>
                </label>
                <label v-for="brand in brands" :key="brand.id" class="sidebar-radio-item" :class="{ active: selectedBrand === brand.id }" data-testid="brand-filter-item" @click="selectBrand(brand.id)">
                  <div class="radio-main-col">
                    <span class="custom-radio" :class="{ checked: selectedBrand === brand.id }"><span class="radio-inner-dot" v-if="selectedBrand === brand.id"></span></span>
                    <span class="radio-title">{{ brandName(brand, currentLang) }}</span>
                  </div>
                  <span class="radio-counter">({{ brand.products_count ?? 0 }})</span>
                </label>
              </div>
            </template>

            <div class="sidebar-divider"></div>

            <!-- Additional Options Checkboxes Section -->
            <div class="sidebar-section-heading">
              {{ currentLang === 'ar' ? 'خيارات إضافية' : 'Additional Options' }}
            </div>

            <div class="sidebar-checkbox-list">
              <!-- 1. In Stock -->
              <label class="sidebar-checkbox-item" @click="toggleInStock">
                <span class="custom-checkbox" :class="{ checked: inStockOnly }">
                  <svg v-if="inStockOnly" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </span>
                <span class="checkbox-text">{{ currentLang === 'ar' ? 'متوفر في المخزون' : 'In Stock' }}</span>
              </label>

              <!-- 2. Discounts & Offers -->
              <label class="sidebar-checkbox-item" @click="toggleDiscount">
                <span class="custom-checkbox" :class="{ checked: hasDiscountOnly }">
                  <svg v-if="hasDiscountOnly" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </span>
                <span class="checkbox-text">{{ currentLang === 'ar' ? 'ضمن العروض' : 'In offers' }}</span>
              </label>
            </div>
          </div>
  </FilterSheet>
</template>
<script setup>
import { toRefs } from 'vue';
import FilterSheet from '../../../components/FilterSheet.vue';
import { brandName } from '../../../domain/brand/siteBrand';
const props = defineProps({ brands: { type: Array, default: () => [] }, selectedBrand: { type: [Number, String], default: null }, selectBrand: { type: Function, default: () => {} }, open: { type: Boolean, default: false }, activeCount: { type: Number, default: 0 }, resultsCount: { type: Number, default: 0 }, resultsLoading: { type: Boolean, default: false }, loading: { type: Boolean, default: false }, categories: { type: Array, default: () => [] }, selectedCategory: { type: [Number, String], default: null }, totalAllCount: { type: Number, default: 0 }, currentLang: { type: String, required: true }, inStockOnly: { type: Boolean, default: false }, hasDiscountOnly: { type: Boolean, default: false }, localized: { type: Function, required: true }, selectCategory: { type: Function, required: true }, toggleInStock: { type: Function, required: true }, toggleDiscount: { type: Function, required: true } });
const emit = defineEmits(['close', 'reset']);
const { brands, selectedBrand, selectBrand, loading, categories, selectedCategory, totalAllCount, currentLang, inStockOnly, hasDiscountOnly, localized, selectCategory, toggleInStock, toggleDiscount } = toRefs(props);
</script>
