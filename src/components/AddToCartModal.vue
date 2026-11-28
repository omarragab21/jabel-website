<template>
  <transition name="toast-slide">
    <div
      v-if="cartState.showModal && product"
      class="cart-toast"
      :class="{ 'is-en': currentLang !== 'ar' }"
      @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave"
    >
      <!-- toast-header -->
      <div class="toast-header">
        <!-- close-btn -->
        <button
          type="button"
          class="close-btn"
          @click="closeToast"
          :aria-label="currentLang === 'ar' ? 'إغلاق' : 'Close'"
        >
          <!-- cancel-01 -->
          <svg class="cancel-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M14.5 5.5L5.5 14.5M5.5 5.5L14.5 14.5" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>

        <!-- header-content -->
        <div class="header-content">
          <span class="header-title">{{ t('cart.added_to_cart') }}</span>
          <!-- success-icon -->
          <div class="success-icon">
            <!-- checkmark-circle-02 -->
            <svg class="check-svg" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="10" cy="10" r="8" stroke="#FFFFFF" stroke-width="1.6"/>
              <path d="M6.8 10.2L8.9 12.3L13.2 8" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </div>
      </div>

      <!-- product-details -->
      <div class="product-details">
        <!-- product-info -->
        <div class="product-info">
          <h4 class="product-name" :title="productName">{{ productName }}</h4>
          <SelectedOptionsChips :options="productOptions" compact />
          <!-- meta -->
          <div class="meta">
            <!-- price-unit -->
            <div class="price-unit">
              <!-- riyal symbol -->
              <CurrencyText class="riyal-symbol currency-text" aria-hidden="true" style="font-size: 15px" />
              <!-- price -->
              <span class="price-value">{{ displayPrice }}</span>
            </div>
          </div>
        </div>

        <!-- product-thumbnail -->
        <div class="product-thumbnail">
          <img
            :src="productImage"
            :alt="productName"
            class="thumb-img"
            @error="handleImageError"
          />
        </div>
      </div>

      <!-- toast-actions -->
      <div class="toast-actions">
        <!-- view-cart-btn -->
        <button type="button" class="view-cart-btn" @click="goToCart">
          {{ t('cart.view_cart') }}
        </button>

        <!-- continue-shopping-btn -->
        <button type="button" class="continue-shopping-btn" @click="closeToast">
          {{ t('cart.continue_shopping') }}
        </button>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { cartState } from '../store/cart';
import { useLocalized } from '../composables/useLocalized';
import { formatPrice } from '../utils/price';
import SelectedOptionsChips from './SelectedOptionsChips.vue';
import { describeSelectedOptions } from '../domain/product/productOptions';

const router = useRouter();
const { t, locale } = useI18n();
const { currentLang, localized } = useLocalized();

const product = computed(() => cartState.lastAddedProduct);
const productOptions = computed(() => describeSelectedOptions(product.value?.selectedOptions, locale.value === 'en' ? 'en' : 'ar'));

const productName = computed(() => {
  if (!product.value) return '';
  return localized(product.value, 'name') || product.value.name_ar || product.value.name || '';
});

const getImageUrl = (path, id) => {
  if (!path) return '/brand/jabel-icon.png';
  const rawPath = typeof path === 'object' && path !== null
    ? (path.image_url || path.url || path.image || path.path || '')
    : path;
  if (!rawPath) return '/brand/jabel-icon.png';
  if (String(rawPath).startsWith('/') || String(rawPath).startsWith('http')) {
    return rawPath;
  }
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'https://backend-tijara-plus-stage.be-kite.com/api';
  return `${baseUrl.replace('/api', '')}/storage/${rawPath}`;
};

const productImage = computed(() => {
  if (!product.value) return '/brand/jabel-icon.png';
  const img = product.value.image || product.value.images?.[0] || product.value.thumbnail;
  return getImageUrl(img, product.value.id);
});

const handleImageError = (e) => {
  if (e?.target) {
    e.target.src = '/brand/jabel-icon.png';
  }
};

const displayPrice = computed(() => {
  if (!product.value) return '0';
  // The API's final price already includes the discount; the product page also
  // passes an already-discounted `price`, so discounting again would show too little.
  // sale_price is the price actually charged (for a variant: the variant's own, offer included).
  const salePrice = Number(product.value.sale_price);
  if (salePrice > 0) return formatPrice(salePrice, { fraction: 'none' });
  const apiFinalPrice = Number(product.value.final_price);
  if (apiFinalPrice > 0) return formatPrice(apiFinalPrice, { fraction: 'none' });
  const price = Number(product.value.price) || 0;
  const discount = Number(product.value.discount) || 0;
  const finalPrice = discount > 0 ? price * (1 - discount / 100) : price;
  return formatPrice(finalPrice, { fraction: 'none' });
});

const closeToast = () => {
  if (typeof cartState.closeModal === 'function') {
    cartState.closeModal();
  } else {
    cartState.showModal = false;
  }
};

const goToCart = () => {
  closeToast();
  router.push('/cart');
};

const onMouseEnter = () => {
  if (cartState._modalTimer) {
    clearTimeout(cartState._modalTimer);
    cartState._modalTimer = null;
  }
};

const onMouseLeave = () => {
  if (cartState.showModal) {
    cartState._modalTimer = setTimeout(() => {
      cartState.showModal = false;
      cartState._modalTimer = null;
    }, 2500);
  }
};
</script>

<style scoped>
/* cart-toast */
.cart-toast {
  position: fixed;
  width: 420px;
  max-width: calc(100vw - 32px);
  min-height: 178px;
  left: 50%;
  top: calc(92px + var(--top-bar-h, 40px)); /* Positioned right below the fixed header on desktop */
  transform: translateX(-50%);

  background: #F8FAFC;
  box-shadow: 0px 4px 16px rgba(0, 0, 0, 0.15);
  border-radius: 12px;
  padding: 16px;
  box-sizing: border-box;

  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;

  z-index: 100000;
  font-family: 'IBM Plex Sans Arabic', sans-serif;
  direction: ltr; /* Keeps Figma visual layout structure */
}

/* toast-header */
.toast-header {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: 0px;
  width: 100%;
  height: 32px;
  box-sizing: border-box;
}

/* close-btn */
.close-btn {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  padding: 0px;
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: #94A3B8;
  transition: background-color 0.2s, color 0.2s;
  flex-shrink: 0;
}

.close-btn:hover {
  background-color: #E2E8F0;
  color: #475569;
}

.cancel-icon {
  width: 20px;
  height: 20px;
}

/* header-content */
.header-content {
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
  align-items: center;
  padding: 0px;
  gap: 12px;
  height: 32px;
}

/* تمت الإضافة إلى السلة */
.header-title {
  font-family: 'IBM Plex Sans Arabic', sans-serif;
  font-style: normal;
  font-weight: 600;
  font-size: 16px;
  line-height: 24px;
  color: #000000;
  text-align: right;
  white-space: nowrap;
}

/* success-icon */
.success-icon {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  padding: 0px;
  width: 32px;
  height: 32px;
  background: #10B981;
  border-radius: 9999px;
  flex-shrink: 0;
}

.check-svg {
  width: 20px;
  height: 20px;
}

/* product-details */
.product-details {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 0px;
  gap: 16px;
  width: 100%;
  min-height: 53px;
  box-sizing: border-box;
}

/* product-info: the name, the chosen options under it, then the price; reads from the right in Arabic */
.product-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 0px;
  gap: 8px;
  flex: 1;
  min-width: 0;
  direction: rtl;
}
.product-info :deep(.selected-options) {
  margin: 0;
}

/* فرن غاز بلت-إن 60 سم */
.product-name {
  width: 100%;
  font-family: 'IBM Plex Sans Arabic', sans-serif;
  font-style: normal;
  font-weight: 500;
  font-size: 16px;
  line-height: 24px;
  text-align: start;
  color: #000000;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* meta */
.meta {
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  padding: 0px;
  width: 100%;
  height: 21px;
}

/* price-unit */
.price-unit {
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
  direction: ltr; /* riyal sign before the amount in both languages */
  align-items: center;
  padding: 0px;
  gap: 4px;
  height: 21px;
}

/* riyal */
.riyal-symbol {
  width: 13.69px;
  height: 15.3px;
  color: #000000;
  flex-shrink: 0;
}

/* 2,199 */
.price-value {
  font-family: 'IBM Plex Sans Arabic', sans-serif;
  font-style: normal;
  font-weight: 700;
  font-size: 14px;
  line-height: 21px;
  color: #000000;
}

/* product-thumbnail */
.product-thumbnail {
  box-sizing: border-box;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  padding: 0px;
  width: 48px;
  height: 48px;
  border: 1px solid #000000;
  border-radius: 6px;
  overflow: hidden;
  background: #FFFFFF;
  flex-shrink: 0;
}

.thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* toast-actions */
.toast-actions {
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  padding: 0px;
  gap: 12px;
  width: 100%;
  height: 37px;
  box-sizing: border-box;
}

/* view-cart-btn */
.view-cart-btn {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  padding: 8px 16px;
  min-width: 97px;
  height: 37px;
  background: var(--color-brand-primary, #000000);
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-family: 'IBM Plex Sans Arabic', sans-serif;
  font-style: normal;
  font-weight: 600;
  font-size: 14px;
  line-height: 21px;
  color: var(--color-brand-contrast, #ffffff);
  box-sizing: border-box;
  transition: background-color 0.2s, opacity 0.2s;
  white-space: nowrap;
}

.view-cart-btn:disabled,
.view-cart-btn:disabled:hover,
.view-cart-btn:disabled:active {
  background: var(--color-disabled-bg);
  border-color: var(--color-disabled-bg);
  color: var(--color-disabled-text);
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.view-cart-btn:hover {
  background: var(--color-button-hover);
}

.view-cart-btn:active { background: var(--color-button-active); }

.view-cart-btn:active {
  opacity: 0.9;
}

/* continue-shopping-btn */
.continue-shopping-btn {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  padding: 8px 16px;
  min-width: 110px;
  height: 37px;
  background: #F8FAFC;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-family: 'IBM Plex Sans Arabic', sans-serif;
  font-style: normal;
  font-weight: 600;
  font-size: 14px;
  line-height: 21px;
  color: #64748B;
  box-sizing: border-box;
  transition: background-color 0.2s, color 0.2s;
  white-space: nowrap;
}

.continue-shopping-btn:hover {
  background-color: #E2E8F0;
  color: #334155;
}

.continue-shopping-btn:active {
  opacity: 0.9;
}

/* Mobile Responsiveness */
@media (max-width: 768px) {
  .cart-toast {
    top: calc(68px + var(--top-bar-h, 40px));
    width: calc(100vw - 32px);
    padding: 16px;
    box-sizing: border-box;
  }
}

@media (max-width: 375px) {
  .cart-toast {
    width: calc(100vw - 24px);
    padding: 14px;
    gap: 10px;
  }

  .header-title {
    font-size: 15px;
  }

  .product-name {
    font-size: 15px;
  }

  .toast-actions {
    gap: 8px;
  }

  .view-cart-btn,
  .continue-shopping-btn {
    padding: 8px 12px;
    font-size: 13px;
  }
}

/* English adjustments if active */
/* English mirrors the toast: the thumbnail and the text start from the left. */
.cart-toast.is-en .toast-header,
.cart-toast.is-en .header-content,
.cart-toast.is-en .product-details,
.cart-toast.is-en .toast-actions {
  flex-direction: row-reverse;
}
.cart-toast.is-en .product-info {
  direction: ltr;
}

/* Transitions */
.toast-slide-enter-active {
  transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1), transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.toast-slide-leave-active {
  transition: opacity 0.22s ease-in, transform 0.22s ease-in;
}

.toast-slide-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(-24px);
}

.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-12px);
}
</style>
