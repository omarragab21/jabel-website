<template>
          <div class="info-column">
            
            <!-- Brand & Title Block -->
            <div class="brand-and-title">
              <!-- image-actions-bar -->
              <div class="image-actions-bar">
                <span v-if="categoryLabel" class="category-name">{{ categoryLabel }}</span>
                <router-link v-if="brandLink" :to="brandLink" class="product-brand-link" data-testid="product-brand">
                  <img v-if="brand.logo" :src="brand.logo" alt="" />
                  <span>{{ brandLabel }}</span>
                </router-link>
                <WishlistHeart :product="product" variant="inline" show-text class="detail-wishlist" />
                <button class="share-action-btn" @click.stop="emit('open-share')" type="button" :title="locale === 'ar' ? 'مشاركة المنتج' : 'Share product'">
                  <span class="share-icon-box"><span class="share-icon-inset"><img :src="shareIcon" alt="" class="share-icon-svg" /></span></span>
                  <span>{{ locale === 'ar' ? 'مشاركة' : 'Share' }}</span>
                </button>
              </div>

              <!-- Product Title -->
              <h1 v-if="localized(product, 'name')" class="main-title">{{ localized(product, 'name') }}</h1>

              <!-- Rating & Model Row -->
              <div class="model-rating-bar">
                <div class="rating-group">
                  <div class="stars-cluster">
                    <img v-for="i in 5" :key="'h-star-'+i" :src="i <= Math.round(computedAverageRating) ? starFilledIcon : starEmptyIcon" alt="" class="star-icon" />
                  </div>
                  <span class="rating-val">{{ Number(computedAverageRating).toFixed(1) }}</span>
                  <span class="rating-count">({{ locale === 'ar' ? `${computedRatingCount} تقييم` : `${computedRatingCount} reviews` }})</span>
                </div>
                <span v-if="product.sku || product.model_number" class="v-line"></span>
                <span v-if="product.sku || product.model_number" class="model-code">{{ locale === 'ar' ? 'الموديل' : 'Model' }}: {{ product.sku || product.model_number }}</span>
              </div>
            </div>

            <!-- Divider Line -->
            <div class="section-divider"></div>

            <!-- Price Block + Stock status -->
            <div v-if="currentPrice !== null" class="price-status-bar">
              <div class="price-group">
                <div class="price-unit" :class="{ 'is-en': locale === 'en' }" dir="ltr">
                  <CurrencyText class="riyal-svg currency-text" aria-hidden="true" style="font-size: 26px" />
                  <span class="price-amount">{{ formatPrice(shownPrice) }}</span>
                </div>
                <div v-if="hasDiscount" class="price-before-row">
                  <div class="price-before-discount" :class="{ 'is-en': locale === 'en' }" dir="ltr">
                    <CurrencyText class="riyal-mask-sm currency-text" aria-hidden="true" style="font-size: 13px" />
                    <span>{{ formatPrice(product.price) }}</span>
                  </div>
                  <span v-if="discountText" class="detail-discount-badge" dir="ltr" data-testid="detail-discount-badge">{{ discountText }}</span>
                </div>
                <span class="vat-tag">{{ locale === 'ar' ? 'شامل ضريبة القيمة المضافة' : 'Includes VAT' }}</span>
                <!-- "Buy X get Y free": the free pieces are counted from the quantity put in the cart -->
                <div v-if="buyGetText" class="buy-get-offer" data-testid="detail-buy-get">
                  <span class="buy-get-badge">{{ buyGetText }}</span>
                  <span class="buy-get-hint">{{ buyGetHintText }}</span>
                </div>
              </div>
              <div class="stock-pill" :class="isProductInStock ? 'is-in-stock' : 'is-out-stock'">
                <span class="stock-dot"></span>
                <span>{{ isProductInStock ? (locale === 'ar' ? 'متوفر في المخزون' : 'In Stock') : (locale === 'ar' ? 'غير متوفر' : 'Out of Stock') }}</span>
              </div>
            </div>

            <!-- Variants: the options are chosen right here on the page; the price, stock and pictures follow the choice -->
            <div v-if="optionGroups.length" class="variant-picker" data-testid="variant-picker">
              <div v-for="group in optionGroups" :key="group.key" class="variant-group" :data-group="group.key">
                <div class="variant-group-head">
                  <span class="variant-group-name">{{ group.name }}</span>
                  <span class="variant-group-value">{{ selectedOptionName(group) }}</span>
                </div>
                <div class="variant-options" role="radiogroup" :aria-label="group.name">
                  <button
                    v-for="option in group.options"
                    :key="option.id"
                    type="button"
                    role="radio"
                    class="variant-option"
                    :class="{
                      'is-selected': optionSelection[group.key] === option.id,
                      'is-soldout': !isOptionInStock(group.key, option.id),
                      'is-swatch': group.isColor && option.hex,
                    }"
                    :aria-checked="optionSelection[group.key] === option.id"
                    :title="option.name"
                    :data-testid="`variant-option-${option.id}`"
                    @click="emit('select-option', { group: group.key, option: option.id })"
                  >
                    <span v-if="group.isColor && option.hex" class="variant-swatch" :style="{ background: option.hex }" aria-hidden="true"></span>
                    <span class="variant-option-text">{{ option.name }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Divider Line -->
            <div v-if="productFeatures.length > 0" class="section-divider"></div>

            <!-- Bullet Specs List (Checkmark circle on the Right, Text on the Left) -->
            <ul v-if="productFeatures.length > 0" class="bullet-specs-list">
              <li v-for="(feat, idx) in productFeatures" :key="idx" class="bullet-spec-item">
                <span class="check-circle-icon"><img :src="checkIcon" alt="" /></span>
                <span class="bullet-spec-text">{{ feat }}</span>
              </li>
            </ul>

            <!-- Divider Line: only under the features list, when there is one -->
            <div v-if="productFeatures.length > 0" class="section-divider"></div>

            <!-- Optional extras the shop offers with this variant (e.g. gift wrapping), priced per unit -->
            <AddonChoices
              v-if="addonOptions.length"
              v-model="chosenAddons"
              class="product-addons"
              :options="addonOptions"
              :lang="locale"
              :currency="currency"
              :show-errors="addonErrorsShown"
            />

            <!-- Purchase Actions: Quantity + Add to Cart -->
            <div class="purchase-actions-bar">
              <div class="qty-control-box">
                <button type="button" class="qty-btn" @click="decreaseQuantity" :aria-label="$t('cart.decrease_qty')">−</button>
                <span class="qty-val">{{ quantity }}</span>
                <button type="button" class="qty-btn" @click="increaseQuantity" :aria-label="$t('cart.increase_qty')">+</button>
              </div>

              <button 
                type="button" 
                class="btn-add-to-cart" 
                :disabled="!isProductInStock"
                @click="handleAddToCart"
              >
                <!-- other_desgin_cases/pharmacy-product-detail--out-of-stock: grey button, no bag, «غير متوفر حالياً». -->
                <span v-if="isProductInStock" class="bag-icon-box"><span class="bag-icon-inset"><img :src="bagIcon" alt="" class="bag-svg" /></span></span>
                <span data-testid="add-to-cart-label">{{ isProductInStock ? (locale === 'ar' ? 'أضف إلى السلة' : 'Add to Cart') : (locale === 'ar' ? 'غير متوفر حالياً' : 'Currently unavailable') }}</span>
              </button>
            </div>

          </div>
</template>
<script setup>
import { computed, ref, toRefs, watch } from 'vue';
import AddonChoices from '../../../components/AddonChoices.vue';
import { addonInputProblem, productAddonOptions } from '../../../domain/cart/cartAddons';
import { discountBadgeText, productBuyGetText } from '../../../domain/product/productDiscount';
import { buyGetHint, buyGetRuleOf } from '../../../domain/offers/buyGetFree.js';
import { brandName, brandProductsLink, productBrand } from '../../../domain/brand/siteBrand';
import WishlistHeart from '../../../components/WishlistHeart.vue';
import shareIcon from '../../../assets/pd-share.svg';
import starFilledIcon from '../../../assets/pd-star-filled.svg';
import starEmptyIcon from '../../../assets/pd-star-empty.svg';
import checkIcon from '../../../assets/pd-check.svg';
import bagIcon from '../../../assets/pd-bag.svg';
import { cartState } from '../../../store/cart';
const props = defineProps({ product: { type: Object, required: true }, locale: { type: String, required: true }, localized: { type: Function, required: true }, computedRatingCount: { type: [Number, String], default: 0 }, computedAverageRating: { type: [Number, String], default: 0 }, formatPrice: { type: Function, required: true }, currentPrice: { type: [Number, String], default: 0 }, bundleDeal: { type: Object, default: null }, currency: { type: String, default: '' }, riyalIcon: { type: String, default: '' }, productFeatures: { type: Array, default: () => [] }, colorOptions: { type: Array, default: () => [] }, selectedColorName: { type: String, default: '' }, isLightColor: { type: Function, required: true }, selectableAttributes: { type: Array, default: () => [] }, selectedAttributes: { type: Object, default: () => ({}) }, optionGroups: { type: Array, default: () => [] }, optionSelection: { type: Object, default: () => ({}) }, isProductInStock: { type: Boolean, default: false }, isOptionInStock: { type: Function, default: () => true }, quantity: { type: Number, default: 1 } });
const emit = defineEmits(['open-share', 'select-image', 'select-color', 'select-attribute', 'select-option', 'update:quantity', 'add-to-cart']);
const { product, locale, localized, computedRatingCount, computedAverageRating, formatPrice, currentPrice, bundleDeal, currency, riyalIcon, productFeatures, isProductInStock, quantity } = toRefs(props);
// Show the sub-category when the product has one, otherwise its category.
const categoryLabel = computed(() => {
  const candidates = [product.value?.subcategory, product.value?.sub_category, product.value?.category];
  for (const candidate of candidates) {
    const name = candidate && typeof candidate === 'object' ? localized.value(candidate, 'name') : '';
    if (name) return name;
  }
  return '';
});
// The product's brand links to that brand's products (nothing is shown for a product without a brand).
const brand = computed(() => productBrand(product.value));
const brandLabel = computed(() => brandName(brand.value, locale.value));
const brandLink = computed(() => (brand.value && brandLabel.value ? brandProductsLink(brand.value) : ''));
// Inside a running bundle the page shows the bundle's price for this product next to the old one.
const shownPrice = computed(() => bundleDeal.value?.price ?? currentPrice.value);
const hasDiscount = computed(() => Number(product.value?.price) > Number(shownPrice.value));
// The same badge the product card shows ("-20%", or the amount saved), for the chosen variant.
const discountText = computed(() => discountBadgeText(product.value, locale.value));
const buyGetText = computed(() => (buyGetRuleOf(product.value) ? productBuyGetText(product.value, locale.value) : ''));
const buyGetHintText = computed(() => buyGetHint(buyGetRuleOf(product.value), locale.value));
const increaseQuantity = () => {
  // Past the stock (counting what the cart already holds) the customer gets the message instead.
  if (cartState.canAdd(product.value, quantity.value + 1)) emit('update:quantity', quantity.value + 1);
};
const decreaseQuantity = () => emit('update:quantity', quantity.value > 1 ? quantity.value - 1 : quantity.value);
// Add-ons of the chosen variant. Switching variant keeps the ticks the new variant also offers.
const addonOptions = computed(() => productAddonOptions(product.value));
const chosenAddons = ref([]);
const addonErrorsShown = ref(false);
watch(addonOptions, (options) => {
  const offered = new Set(options.map((option) => option.id));
  chosenAddons.value = chosenAddons.value.filter((addon) => offered.has(Number(addon.id)));
  addonErrorsShown.value = false;
});
const handleAddToCart = () => {
  const lang = locale.value === 'en' ? 'en' : 'ar';
  const invalid = chosenAddons.value.some((addon) => addonInputProblem(addonOptions.value.find((option) => option.id === Number(addon.id)), addon.draft ?? addon.input_value, lang));
  if (invalid) {
    addonErrorsShown.value = true;
    return;
  }
  addonErrorsShown.value = false;
  emit('add-to-cart', chosenAddons.value.map(({ draft: _draft, ...addon }) => addon));
};
const selectedOptionName = (group) => group.options.find((option) => option.id === props.optionSelection[group.key])?.name || '';
</script>

<style scoped>
.product-addons { margin-bottom: 16px; }
.buy-get-offer { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; margin-top: 8px; }
.buy-get-badge { display: inline-block; padding: 3px 12px; border-radius: 999px; background: #e8f5e9; color: #2e7d32; font-size: 13px; font-weight: 700; }
.buy-get-hint { color: #4b5563; font-size: 12px; }
</style>
