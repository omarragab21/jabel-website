<template>
        <!-- Main Products Column (Left in RTL) -->
        <main class="mockup-main-column">
          <!-- Loading State -->
          <div v-if="loading" class="loading-container">
            <div class="loading-spinner"></div>
            <p>{{ $t('common.loading') }}</p>
          </div>

          <!-- The offers could not be read: not the same thing as having none -->
          <div v-else-if="failed" class="empty-results-box" data-testid="offers-error">
            <h3>{{ currentLang === 'ar' ? 'تعذّر تحميل العروض' : 'Could not load the offers' }}</h3>
            <button type="button" class="pag-btn" style="width: auto; padding: 0 16px" @click="emit('retry')">{{ currentLang === 'ar' ? 'إعادة المحاولة' : 'Try again' }}</button>
          </div>

          <!-- Empty State -->
          <div v-else-if="filteredProducts.length === 0" class="empty-results-box">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <h3>{{ $t('products.no_products') }}</h3>
            <p>{{ currentLang === 'ar' ? 'لا توجد منتجات مطابقة لهذا العرض حالياً' : 'No products found matching this offer currently.' }}</p>
          </div>

          <!-- 3x3 Products Grid (280x420 standard cards) -->
          <div v-else class="mockup-products-grid">
            <product-card 
              v-for="product in paginatedProducts" 
              :key="product.id" 
              :product="product" 
              server-price
              @click="emit('open-product', product)"
              @add-to-cart="emit('add-to-cart', product)"
            />
          </div>

          <!-- Bottom Pagination Bar: only when there is more than one page -->
          <div class="mockup-pagination-row" v-if="!loading && !failed && totalPages > 1">
            <!-- Left in RTL: Counter -->
            <div class="pagination-info-text">
              {{ currentLang === 'ar' 
                ? `عرض ${firstShown}-${firstShown + paginatedProducts.length - 1} من ${filteredProducts.length} منتج` 
                : `Showing ${firstShown}-${firstShown + paginatedProducts.length - 1} of ${filteredProducts.length} products` 
              }}
            </div>

            <!-- Right in RTL: Numbered page controls -->
            <div class="pagination-buttons-group">
              <button class="pag-btn pag-arrow" :disabled="currentPage === 1" @click="emit('change-page', currentPage - 1)">
                <span>‹</span>
              </button>
              <button 
                v-for="p in totalPages" 
                :key="p" 
                class="pag-btn pag-number" 
                :class="{ active: currentPage === p }" 
                @click="emit('change-page', p)"
              >
                {{ p }}
              </button>
              <button class="pag-btn pag-arrow" :disabled="currentPage >= totalPages" @click="emit('change-page', currentPage + 1)">
                <span>›</span>
              </button>
            </div>
          </div>
        </main>
</template>
<script setup>
import { computed } from 'vue';
import ProductCard from '../../product/components/ProductCard.vue';

const props = defineProps({
  currentLang: { type: String, required: true },
  localized: { type: Function, required: true },
  currentOffer: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  failed: { type: Boolean, default: false },
  filteredProducts: { type: Array, default: () => [] },
  paginatedProducts: { type: Array, default: () => [] },
  currentPage: { type: Number, default: 1 },
  perPage: { type: Number, default: 9 },
  totalPages: { type: Number, default: 1 },
});
const firstShown = computed(() => (props.currentPage - 1) * props.perPage + 1);
const emit = defineEmits(['retry', 'open-product', 'add-to-cart', 'change-page']);
</script>
