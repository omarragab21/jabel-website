<template>
  <!-- On a category with a colour (set in the dashboard), the page background behind everything takes that colour. -->
  <div class="products-page" :class="{ 'has-category-color': hasCategoryColor }" :style="categoryStyle" :dir="currentLang === 'ar' ? 'rtl' : 'ltr'" data-testid="products-page">
    <!-- 1. Top Section: Breadcrumbs & Title (Container) -->
    <div class="container">
      <!-- Breadcrumbs -->
      <nav class="breadcrumb-flow" :aria-label="$t('common.breadcrumb')">
        <router-link to="/" class="crumb-link">{{ currentLang === 'ar' ? 'الرئيسية' : 'Home' }}</router-link>
        <span class="crumb-separator" aria-hidden="true">
          <svg class="crumb-arrow-svg" width="4" height="7" viewBox="0 0 4 7" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3.59736 0.676858C3.51667 0.737802 3.2758 0.919755 3.13694 1.02812C2.85884 1.24516 2.48929 1.54171 2.12085 1.86161C1.75054 2.18313 1.38989 2.52089 1.12477 2.82095C0.991829 2.9714 0.890812 3.10357 0.825063 3.21264C0.763226 3.31521 0.750367 3.3758 0.750367 3.3758C0.750367 3.3758 0.763227 3.43462 0.825061 3.53719C0.890809 3.64625 0.991825 3.77842 1.12477 3.92888C1.38989 4.22893 1.75054 4.56669 2.12085 4.88821C2.4893 5.20811 2.85885 5.50467 3.13696 5.7217C3.27582 5.83007 3.51635 6.01177 3.59704 6.07271C3.7638 6.19553 3.79977 6.43053 3.67695 6.59729C3.55413 6.76405 3.31938 6.79968 3.15262 6.67686L3.15135 6.6759C3.06672 6.61198 2.81722 6.42353 2.67554 6.31296C2.39115 6.09103 2.0107 5.78581 1.62914 5.45453C1.24946 5.12487 0.860106 4.76204 0.562729 4.42548C0.41442 4.25763 0.281061 4.08748 0.182748 3.9244C0.0906402 3.77161 0 3.57816 0 3.37491C0 3.17165 0.0906433 2.97821 0.182751 2.82542C0.281064 2.66234 0.414422 2.49219 0.56273 2.32434C0.860105 1.98779 1.24945 1.62495 1.62914 1.29529C2.01068 0.964013 2.39113 0.658798 2.67552 0.436859C2.8173 0.326216 3.06681 0.137753 3.15127 0.0739647L3.15236 0.0731398C3.31912 -0.0496775 3.55411 -0.0142297 3.67692 0.152531C3.79974 0.319286 3.7641 0.554038 3.59736 0.676858Z" fill="#000000"/>
          </svg>
        </span>
        <!-- A brand's page sits under "brands" -->
        <template v-if="selectedBrand">
          <router-link to="/brands" class="crumb-link" data-testid="crumb-brands">{{ currentLang === 'ar' ? 'العلامات التجارية' : 'Brands' }}</router-link>
          <span class="crumb-separator" aria-hidden="true">
            <svg class="crumb-arrow-svg" width="4" height="7" viewBox="0 0 4 7" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3.59736 0.676858C3.51667 0.737802 3.2758 0.919755 3.13694 1.02812C2.85884 1.24516 2.48929 1.54171 2.12085 1.86161C1.75054 2.18313 1.38989 2.52089 1.12477 2.82095C0.991829 2.9714 0.890812 3.10357 0.825063 3.21264C0.763226 3.31521 0.750367 3.3758 0.750367 3.3758C0.750367 3.3758 0.763227 3.43462 0.825061 3.53719C0.890809 3.64625 0.991825 3.77842 1.12477 3.92888C1.38989 4.22893 1.75054 4.56669 2.12085 4.88821C2.4893 5.20811 2.85885 5.50467 3.13696 5.7217C3.27582 5.83007 3.51635 6.01177 3.59704 6.07271C3.7638 6.19553 3.79977 6.43053 3.67695 6.59729C3.55413 6.76405 3.31938 6.79968 3.15262 6.67686L3.15135 6.6759C3.06672 6.61198 2.81722 6.42353 2.67554 6.31296C2.39115 6.09103 2.0107 5.78581 1.62914 5.45453C1.24946 5.12487 0.860106 4.76204 0.562729 4.42548C0.41442 4.25763 0.281061 4.08748 0.182748 3.9244C0.0906402 3.77161 0 3.57816 0 3.37491C0 3.17165 0.0906433 2.97821 0.182751 2.82542C0.281064 2.66234 0.414422 2.49219 0.56273 2.32434C0.860105 1.98779 1.24945 1.62495 1.62914 1.29529C2.01068 0.964013 2.39113 0.658798 2.67552 0.436859C2.8173 0.326216 3.06681 0.137753 3.15127 0.0739647L3.15236 0.0731398C3.31912 -0.0496775 3.55411 -0.0142297 3.67692 0.152531C3.79974 0.319286 3.7641 0.554038 3.59736 0.676858Z" fill="#000000"/>
            </svg>
          </span>
        </template>
        <span class="crumb-current">{{ pageTitleOrBlank(currentLang === 'ar' ? 'المنتجات' : 'Products') }}</span>
      </nav>

      <!-- Page Title Row. A brand's page has none: its name is the title inside the banner below. -->
      <div v-if="!isBrandPage" class="mockup-title-row" data-testid="category-banner">
        <h1 class="mockup-page-title">{{ pageTitleOrBlank(currentLang === 'ar' ? 'جميع منتجات' : 'All Products') }}</h1>
        <span v-if="loading && !products.length" class="sk-shimmer sk-line" style="width: 90px" role="status" aria-busy="true"></span>
        <span v-else class="mockup-count-badge">({{ totalProductsCount }} {{ currentLang === 'ar' ? 'منتج' : 'products' }})</span>
      </div>

      <!-- The chosen brand: its logo and description -->
      <div v-if="currentBrand" class="brand-banner" data-testid="brand-banner">
        <img v-if="currentBrand.logo" :src="currentBrand.logo" :alt="currentBrandTitle" />
        <div class="brand-banner-text">
          <h1 class="brand-banner-name">{{ currentBrandTitle }}</h1>
          <p v-if="currentBrandDescription" class="brand-banner-desc">{{ currentBrandDescription }}</p>
        </div>
      </div>
    </div>

    <!-- 2. Full-width Results & Sorting Bar (100% edge-to-edge) -->
    <div class="mockup-results-bar-fullwidth">
      <div class="container bar-inner-content">
        <!-- Right side (in RTL): Results Count -->
 <div v-if="loading && !products.length" class="sk-shimmer sk-line" style="width: 200px" role="status" aria-busy="true"></div>
        <div v-else class="mockup-results-count">
          {{ currentLang === 'ar' 
            ? `عرض ${products.length} من أصل ${totalProductsCount} منتج متوفر` 
            : `Showing ${products.length} of ${totalProductsCount} available products` 
          }}
        </div>

        <!-- Mobile / tablet: opens the filters bottom sheet -->
        <button
          type="button"
          class="mobile-filter-btn"
          :class="{ 'has-active': activeFiltersCount > 0 }"
          aria-haspopup="dialog"
          :aria-expanded="filtersOpen ? 'true' : 'false'"
          @click="filtersOpen = true"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
          </svg>
          <span>{{ currentLang === 'ar' ? 'تصفية' : 'Filter' }}</span>
          <span v-if="activeFiltersCount" class="mobile-filter-badge">{{ activeFiltersCount }}</span>
        </button>

        <!-- Left side (in RTL): Sort Dropdown -->
        <div class="mockup-sort-group">
          <span class="mockup-sort-label">{{ currentLang === 'ar' ? 'ترتيب حسب:' : 'Sort by:' }}</span>
          <div class="mockup-sort-box">
            <select v-model="sortBy" class="mockup-sort-select" @change="changeSort">
              <option value="newest">{{ currentLang === 'ar' ? 'الأحدث' : 'Newest' }}</option>
              <option value="price_asc">{{ currentLang === 'ar' ? 'السعر: من الأقل للأعلى' : 'Price: Low to High' }}</option>
              <option value="price_desc">{{ currentLang === 'ar' ? 'السعر: من الأعلى للأقل' : 'Price: High to Low' }}</option>
            </select>
            <svg class="mockup-sort-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </div>
        </div>
      </div>
    </div>

    <!-- Active filters (mobile / tablet only) -->
    <div v-if="activeFilterChips.length" class="container">
      <div class="active-filter-chips" role="list">
        <button
          v-for="chip in activeFilterChips"
          :key="chip.key"
          type="button"
          class="filter-chip"
          role="listitem"
          :aria-label="(currentLang === 'ar' ? 'إزالة الفلتر: ' : 'Remove filter: ') + chip.label"
          @click="chip.remove()"
        >
          <span>{{ chip.label }}</span>
          <span class="filter-chip-x" aria-hidden="true">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </span>
        </button>
        <button type="button" class="filter-chips-clear" @click="resetFilters">
          {{ currentLang === 'ar' ? 'مسح الكل' : 'Clear all' }}
        </button>
      </div>
    </div>

    <!-- 3. Content Layout: Sidebar + Grid (Container) -->
    <div class="container">
      <div class="mockup-content-layout">
        <ProductFiltersSidebar
          :open="filtersOpen"
          :active-count="activeFiltersCount"
          :results-count="totalProductsCount"
          :results-loading="loading"
          @close="filtersOpen = false"
          @reset="resetFilters"
          :loading="categoriesLoading"
          :categories="categories"
          :selected-category="selectedCategory"
          :total-all-count="totalAllCount"
          :current-lang="currentLang"
          :brands="brands"
          :selected-brand="selectedBrand"
          :select-brand="selectBrand"
          :in-stock-only="inStockOnly"
          :has-discount-only="hasDiscountOnly"
          :localized="localized"
          :select-category="selectCategory"
          :toggle-in-stock="toggleInStock"
          :toggle-discount="toggleDiscount"
        />
        <!-- other_desgin_cases/furniture-network-error: the products could not be loaded at all. -->
        <div v-if="loadFailed && !loading" class="products-load-error">
          <LoadErrorState @retry="fetchProducts()" />
        </div>
        <ProductResultsGrid
          v-else
          :products="products"
          :loading="loading"
          :data-notice="dataNotice"
          :current-lang="currentLang"
          :current-page="currentPage"
          :per-page="perPage"
          :total-products-count="totalProductsCount"
          :total-pages="totalPages"
          @open-product="goToProduct"
          @add-to-cart="addProductToCart"
          @change-page="changePage"
        />
    </div>
  </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch, onUnmounted } from 'vue';
import { categoryHeroStyle } from '../../../utils/categoryColor';
import { useRoute, useRouter } from 'vue-router';
import { isCancelledRequest } from '../../../config/axios';
import ProductFiltersSidebar from '../components/ProductFiltersSidebar.vue';
import ProductResultsGrid from '../components/ProductResultsGrid.vue';
import LoadErrorState from '../../../components/LoadErrorState.vue';
import { addProductToCart as addToCartWithOptions } from '../../../store/optionPicker';
import { useOffers } from '../composables/useOffers';
import { useLocalized } from '../../../composables/useLocalized';
import { useSEO } from '../../../composables/useSEO';
import { useApiUpdates } from '../../../composables/useApiUpdates';
import { trackSearch } from '../../../utils/metaPixel';
import { productService } from '../services/productService';
import { brandDescription, brandName, parseBrandQuery } from '../../../domain/brand/siteBrand';

const router = useRouter();
const route = useRoute();

const { localized, currentLang } = useLocalized();
const { fetchOffers } = useOffers();

useSEO({
  title: 'جميع المنتجات',
  description: 'تسوقوا الفيتامينات والمكملات الغذائية ومنتجات العناية بالبشرة والشعر والأم والطفل من صيدليات الجبل. منتجات أصلية ومرخصة وتوصيل سريع لجميع المحافظات.',
  keywords: 'صيدليات الجبل, منتجات صيدلية, فيتامينات, مكملات غذائية, العناية بالبشرة, العناية بالشعر, الأم والطفل, Dr. Jable'
});

// State
const products = ref([]);
const categories = ref([]);
const loading = ref(true);
// The last load failed (no answer or a server error): the grid shows the retry card instead of «no products».
const loadFailed = ref(false);
const categoriesLoading = ref(true);
const dataNotice = ref('');
const totalCount = ref(0);
const allProductsCount = ref(0);
const totalPages = ref(1);
const currentPage = ref(1);
const perPage = ref(9);
// «الأكثر ملائمة» was removed (it sorted nothing); an old link that still carries it opens on «newest».
const SORTS = ['newest', 'price_asc', 'price_desc'];
const sortFromQuery = (value) => (SORTS.includes(value) ? value : 'newest');
const sortBy = ref('newest');

// Filters
const selectedCategory = ref(null);
const selectedBrand = ref(parseBrandQuery(route.query.brand_id));
const brands = ref([]);
// False until the brand list has answered once: a brand page waits for it instead of flashing the generic title.
const brandsLoaded = ref(false);
const inStockOnly = ref(false);
const hasDiscountOnly = ref(false);
const filtersOpen = ref(false);

const activeFiltersCount = computed(
  () => (selectedCategory.value ? 1 : 0) + (selectedBrand.value ? 1 : 0) + (inStockOnly.value ? 1 : 0) + (hasDiscountOnly.value ? 1 : 0),
);

const totalAllCount = computed(() => {
  return allProductsCount.value || totalCount.value || 0;
});

const totalProductsCount = computed(() => {
  return totalCount.value || 0;
});

// The colour picked for the category in the dashboard becomes the page background
// (a sub-category without its own colour takes its main category's).
const categoryStyle = computed(() => categoryHeroStyle(selectedCategory.value, categories.value));
const hasCategoryColor = computed(() => Boolean(categoryStyle.value['--category-color']));

const currentCategoryTitle = computed(() => {
  if (selectedCategory.value) {
    const cat = categories.value.find(c => c.id === selectedCategory.value);
    if (cat) return localized(cat, 'name');
  }
  return null;
});

const currentBrand = computed(() => (selectedBrand.value ? brands.value.find((brand) => String(brand.id) === String(selectedBrand.value)) || null : null));
// The brand is shown (or still loading); an unknown brand id keeps the ordinary title.
const isBrandPage = computed(() => Boolean(selectedBrand.value) && (!brandsLoaded.value || Boolean(currentBrand.value)));
const currentBrandTitle = computed(() => (currentBrand.value ? brandName(currentBrand.value, currentLang.value) : null));
const currentBrandDescription = computed(() => (currentBrand.value ? brandDescription(currentBrand.value, currentLang.value) : ''));

// The brand's name; while a brand page is still waiting for its brand, blank rather than the generic title.
const pageTitleOrBlank = (fallback) => {
  if (currentBrandTitle.value) return currentBrandTitle.value;
  if (selectedBrand.value && !brandsLoaded.value) return '';
  return currentCategoryTitle.value || fallback;
};

const activeFilterChips = computed(() => {
  const ar = currentLang.value === 'ar';
  const chips = [];
  if (selectedCategory.value && currentCategoryTitle.value) {
    chips.push({ key: 'category', label: currentCategoryTitle.value, remove: () => selectCategory(null) });
  }
  if (selectedBrand.value && currentBrandTitle.value) {
    chips.push({ key: 'brand', label: currentBrandTitle.value, remove: () => selectBrand(null) });
  }
  if (inStockOnly.value) chips.push({ key: 'stock', label: ar ? 'متوفر في المخزون' : 'In Stock', remove: toggleInStock });
  if (hasDiscountOnly.value) chips.push({ key: 'offers', label: ar ? 'ضمن العروض' : 'In offers', remove: toggleDiscount });
  return chips;
});

// Keeps ?brand_id= in step with the filter; the route watcher then refetches.
const syncBrandQuery = (brandId) => {
  const query = { ...route.query };
  if (brandId) query.brand_id = String(brandId); else delete query.brand_id;
  // the watcher rebuilds the category from the URL, so a category picked in the sidebar has to be in it too
  if (selectedCategory.value) { query.category_id = String(selectedCategory.value); delete query.subcategory_id; }
  delete query.page;
  router.push({ path: route.path, query });
};

const resetFilters = () => {
  selectedCategory.value = null;
  selectedBrand.value = null;
  if (route.query.brand_id) syncBrandQuery(null);
  inStockOnly.value = false;
  hasDiscountOnly.value = false;
  currentPage.value = 1;
  fetchProducts();
};

const selectCategory = (catId) => {
  selectedCategory.value = catId;
  currentPage.value = 1;
  fetchProducts();
};

const selectBrand = (brandId) => {
  selectedBrand.value = brandId;
  currentPage.value = 1;
  syncBrandQuery(brandId);
};

const toggleInStock = () => {
  inStockOnly.value = !inStockOnly.value;
  currentPage.value = 1;
  fetchProducts();
};

const toggleDiscount = () => {
  hasDiscountOnly.value = !hasDiscountOnly.value;
  currentPage.value = 1;
  fetchProducts();
};


const changeSort = () => {
  currentPage.value = 1;
  fetchProducts();
};

const goToProduct = (product) => {
  router.push(`/product/${product.id}`);
};

const addProductToCart = (product) => addToCartWithOptions(product);

const changePage = (page) => {
  currentPage.value = page;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  fetchProducts();
};

// The brands that have products, for the filter. A failure just hides the filter.
const fetchBrands = async () => {
  try {
    const list = await productService.getBrandsWithProductCounts({ with_products_only: 1, per_page: 50 });
    brands.value = Array.isArray(list) ? list : [];
  } catch (err) {
    console.error('Failed to fetch brands:', err);
    brands.value = [];
  } finally {
    brandsLoaded.value = true;
  }
};

const fetchCategories = async ({ quiet = false } = {}) => {
  if (!quiet) categoriesLoading.value = true;
  try {
    const list = await productService.getCategoriesWithProductCounts({ is_active: 1 });
    categories.value = Array.isArray(list) ? list : [];
    try {
      allProductsCount.value = await productService.getProductCount({ is_active: 1 });
    } catch (countError) {
      console.error('Failed to fetch all products count:', countError);
      allProductsCount.value = 0;
    }
  } catch (err) {
    console.error('Failed to fetch categories:', err);
    categories.value = [];
  } finally {
    categoriesLoading.value = false;
  }
};

let requestController = null;
let requestSequence = 0;

// quiet: a background update of data already on screen (no loading state, cards stay in place).
const fetchProducts = async ({ quiet = false } = {}) => {
  requestController?.abort();
  const controller = new AbortController();
  requestController = controller;
  const sequence = ++requestSequence;
  if (!quiet) loading.value = true;
  dataNotice.value = '';
  loadFailed.value = false;

  try {
    const rawSearch = String(route.query.search || route.query.q || route.query.keyword || '').trim();
    if (rawSearch.length === 1) {
      products.value = [];
      totalCount.value = 0;
      totalPages.value = 1;
      loading.value = false;
      return;
    }
    const params = {
      page: currentPage.value,
      per_page: perPage.value,
      category_id: selectedCategory.value || undefined,
      brand_id: selectedBrand.value || undefined,
      sort_by: sortBy.value,
      in_stock: inStockOnly.value ? 1 : 0,
      has_discount: hasDiscountOnly.value ? 1 : undefined,
      has_offer: hasDiscountOnly.value ? 1 : undefined,
      is_active: 1
    };

    if (rawSearch.length >= 2) params.search = rawSearch;

    const result = await productService.getProducts(params, { signal: controller.signal });
    if (sequence !== requestSequence || controller.signal.aborted) return;
    products.value = result.items;
    totalCount.value = result.total;
    totalPages.value = Math.max(1, result.last_page || 1);
    currentPage.value = result.current_page || currentPage.value;
    if (result.stale) {
      dataNotice.value = currentLang.value === 'ar'
        ? 'تعذر تحديث الكتالوج. نعرض آخر بيانات ناجحة.'
        : 'The catalog could not be refreshed. Showing the last successful data.';
    }

    if (rawSearch.length >= 2) {
      trackSearch(rawSearch);
    }
  } catch (err) {
    if (isCancelledRequest(err) || controller.signal.aborted || sequence !== requestSequence) return;
    console.error('Failed to fetch products:', err);
    products.value = [];
    totalCount.value = 0;
    totalPages.value = 1;
    loadFailed.value = true;
  } finally {
    if (sequence === requestSequence) loading.value = false;
  }
};

let routeSearchTimeout = null;
const queryCategoryId = () => route.query.category_id || route.query.subcategory_id;
watch(() => [route.query.category_id, route.query.subcategory_id, route.query.brand_id, route.query.search, route.query.q, route.query.keyword, route.query.page, route.query.sort_by], () => {
  selectedCategory.value = queryCategoryId() ? parseInt(queryCategoryId(), 10) : null;
  selectedBrand.value = parseBrandQuery(route.query.brand_id);
  currentPage.value = route.query.page ? Math.max(1, parseInt(route.query.page, 10) || 1) : 1;
  sortBy.value = sortFromQuery(route.query.sort_by);
  clearTimeout(routeSearchTimeout);
  const hasSearchQuery = Boolean(route.query.search || route.query.q || route.query.keyword);
  routeSearchTimeout = setTimeout(() => fetchProducts(), hasSearchQuery ? 300 : 0);
}, { immediate: true });

// Rendered from the cached catalogue at once; a newer copy from the background refresh updates it quietly.
useApiUpdates(['/v1/website/products', '/v1/website/categories', '/v1/website/offers', '/v1/website/brands'], () => Promise.allSettled([
  fetchProducts({ quiet: true }),
  fetchCategories({ quiet: true }),
  fetchBrands(),
]));

onMounted(async () => {
  if (queryCategoryId()) {
    selectedCategory.value = parseInt(queryCategoryId(), 10);
  }
  await Promise.allSettled([fetchCategories(), fetchOffers(), fetchBrands()]);
});

onUnmounted(() => {
  requestController?.abort();
  clearTimeout(routeSearchTimeout);
});
</script>

<style src="../styles/products.css"></style>
<style src="../../../styles/mobile-filter.css"></style>
