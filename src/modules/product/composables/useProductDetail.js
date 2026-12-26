import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import api, { isCancelledRequest } from '../../../config/axios';
import { cartState } from '../../../store/cart';
import { addProductToCart } from '../../../store/optionPicker';
import { authState } from '../../../store/auth';
import { useOffers } from './useOffers';
import { useLocalized } from '../../../composables/useLocalized';
import { useSettings } from '../../../composables/useSettings';
import { PRODUCT_TABS_KEY, resolveProductTabs, tabTitle } from '../../../domain/product/productTabs';
import { useSEO } from '../../../composables/useSEO';
import { useApiUpdates } from '../../../composables/useApiUpdates';
import { trackViewContent } from '../../../utils/metaPixel';
import { productService } from '../services/productService';
import { normalizeSiteReview } from '../../../services/siteDataMappers';
import { useProductContent } from './useProductContent';
import { useProductVisuals } from './useProductVisuals';
import riyalIcon from '../../../assets/riyal.svg';
import { formatPrice } from '../../../utils/price';
import { isLoadFailure } from '../../../domain/site/statusStates';
import {
  applyVariant,
  buildVariantModel,
  chooseVariantOption,
  defaultVariant,
  optionHasStock,
  resolveVariant,
  selectionOfVariant,
  variantGallery,
} from '../../../domain/product/productVariants';
export function useProductDetail() {
const { getActiveOfferForProduct, calculatePriceWithOffer, fetchOffers, getBundleDeal } = useOffers();
const { t, locale } = useI18n();
const { localized, localizedValue } = useLocalized();
const { currency, fetchSettings, getSetting } = useSettings();

const route = useRoute();
const router = useRouter();

// The product as loaded from the API, and the variant the customer chose on the page. `product` is the loaded
// product with the chosen variant applied (its price, offer price, stock and pictures), so everything that reads it
// (price, gallery, stock pill, wishlist, cart line) follows the choice without knowing about variants.
const loadedProduct = ref(null);
const variantSelection = ref({});
const variantModel = computed(() => buildVariantModel(loadedProduct.value));
const selectedVariant = computed(() => resolveVariant(variantModel.value, variantSelection.value) || defaultVariant(variantModel.value));
const product = computed({
  get: () => applyVariant(loadedProduct.value, selectedVariant.value, variantModel.value),
  set: (value) => { loadedProduct.value = value; },
});
const relatedProducts = ref([]);
const loading = ref(true);
// The last load failed without an answer (or with a server error), unlike a product that does not exist (404).
const loadFailed = ref(false);
let productController = null;
let productRequestSequence = 0;
const currentImageIndex = ref(0);
const quantity = ref(1);
const selectedAttributes = ref({});
// The options the customer chooses from on the page (one group per attribute), and the chosen option id per group.
const optionGroups = computed(() => (variantModel.value.hasChoices ? variantModel.value.groups : []));
const optionSelection = computed(() => variantSelection.value);
const activeTab = ref('overview');
const parentCategory = ref(null);

// Lightbox
const showLightbox = ref(false);
const lightboxIndex = ref(0);

// Share & Review Modals
const showShareModal = ref(false);
const showAddReviewModal = ref(false);
const linkCopied = ref(false);

const shareTo = (platform) => {
  const url = encodeURIComponent(window.location.href);
  const fallbackName = locale.value === 'en'
    ? (product.value?.name_en || product.value?.name_ar)
    : (product.value?.name_ar || product.value?.name_en);
  const title = encodeURIComponent(
    localized(product.value, 'name') || fallbackName || product.value?.name || ''
  );
  
  if (platform === 'whatsapp') {
    window.open(`https://api.whatsapp.com/send?text=${title} - ${url}`, '_blank', 'noopener,noreferrer');
  } else if (platform === 'facebook') {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank', 'noopener,noreferrer');
  }
};

const copyLink = () => {
  navigator.clipboard.writeText(window.location.href).then(() => {
    linkCopied.value = true;
    setTimeout(() => {
      linkCopied.value = false;
      showShareModal.value = false;
    }, 2000);
  });
};

const openLightbox = (index) => {
  lightboxIndex.value = index;
  showLightbox.value = true;
  document.body.style.overflow = 'hidden';
};

const closeLightbox = () => {
  showLightbox.value = false;
  document.body.style.overflow = '';
};

const nextLightbox = () => {
  if (lightboxIndex.value < allImages.value.length - 1) {
    lightboxIndex.value++;
  } else {
    lightboxIndex.value = 0;
  }
};

const prevLightbox = () => {
  if (lightboxIndex.value > 0) {
    lightboxIndex.value--;
  } else {
    lightboxIndex.value = allImages.value.length - 1;
  }
};

// Tabs definition matching exact Figma order and titles
const hasProductContent = (field) => {
  const value = localized(product.value, field);
  if (Array.isArray(value)) return value.some((item) => String(item ?? '').trim());
  return String(value ?? '').trim() !== '';
};

const hasProductAttributes = computed(() => {
  const attrs = product.value?.attributes || product.value?.raw_attributes;
  return Boolean(attrs && typeof attrs === 'object' && Object.keys(attrs).length > 0);
});

// A tab shows only when the product has the data it is set to show.
const tabHasContent = (source) => ({
  overview: () => hasProductContent('description'),
  features: () => hasProductContent('features'),
  specs: () => hasProductAttributes.value,
  installation: () => hasProductContent('tips'),
  shipping: () => hasProductContent('shipping_info'),
}[source]?.() ?? false);

// Every picture of every variant, labelled with its variant, for the «Product images» tab under the page.
const variantImages = computed(() => variantGallery(variantModel.value).map((item) => ({ ...item, src: getImageUrl(item.src, loadedProduct.value?.id) })));
const hasPictureGallery = computed(() => variantImages.value.length > 1);

const tabOptions = computed(() => {
  // Tabs, their order and their names come from the dashboard (Settings > Product details).
  const lang = locale.value === 'ar' ? 'ar' : 'en';
  const tabs = resolveProductTabs(getSetting(PRODUCT_TABS_KEY))
    .filter((tab) => tabHasContent(tab.source))
    .map((tab) => ({ id: tab.id, label: tabTitle(tab, lang) }));
  // Product pictures (only when the variants have more than one) come before the reviews, which are always last.
  if (hasPictureGallery.value) tabs.push({ id: 'images', label: locale.value === 'ar' ? 'صور المنتج' : 'Product images' });
  tabs.push({ id: 'reviews', label: locale.value === 'ar' ? 'التقييمات' : 'Reviews' });
  return tabs;
});

// The page opens on the first tab (Overview in the design) and stays on it until the visitor picks another one.
// The tabs are rebuilt as the product and the «Product details» settings arrive, in either order: when the settings
// come last the list is only «Reviews» for a moment, and the page must not stay on it once the real tabs exist.
let programmaticTab = false;
let visitorPickedTab = false;
const showTab = (id) => {
  if (!id || activeTab.value === id) return;
  programmaticTab = true;
  activeTab.value = id;
};
watch(activeTab, () => {
  if (programmaticTab) programmaticTab = false;
  else visitorPickedTab = true;
}, { flush: 'sync' });

watch(() => product.value?.id, () => {
  visitorPickedTab = false;
  showTab(tabOptions.value[0]?.id);
}, { flush: 'post' });

watch(tabOptions, (tabs) => {
  if (!Array.isArray(tabs) || tabs.length === 0) return;
  if (!visitorPickedTab) { showTab(tabs[0].id); return; }
  if (!tabs.some((tab) => tab.id === activeTab.value)) showTab(tabs[0].id);
}, { immediate: true });

// Multi-Image Gallery
// The gallery beside the name shows the product's own pictures; the variants' pictures are in the «Product images» tab.
const allImages = computed(() => {
  const images = [];
  const source = loadedProduct.value;
  const pId = source?.id;
  if (source?.images && Array.isArray(source.images) && source.images.length > 0) {
    source.images.forEach(img => {
      images.push(getImageUrl(img, pId));
    });
  } else if (source?.image) {
    images.push(getImageUrl(source.image, pId));
  }

  // The API can list one picture twice (the main one again among the rest): each is shown once.
  const unique = [...new Set(images)];
  return unique.length ? unique : ['/brand/jabel-icon.png'];
});

const getImageUrl = (path, id) => {
  if (typeof path === 'object' && path !== null) {
    path = path.image_url || path.url || path.image || path.path || '';
  }
  if (!path) {
    return '/brand/jabel-icon.png';
  }
  if (typeof path === 'string' && (path.startsWith('http') || path.startsWith('/'))) return path;
  const baseUrl = api.defaults.baseURL || 'https://backend-tijara-plus-stage.be-kite.com/api';
  return `${baseUrl.replace('/api', '')}/storage/${path}`;
};

const handleImageError = (event) => {
  const fallback = '/brand/jabel-icon.png';
  if (event?.target?.getAttribute('src') !== fallback) {
    event.target.src = fallback;
  }
};


// Stock Status logic
const isProductInStock = computed(() => {
  if (!product.value) return true;
  if (product.value.stock !== undefined && product.value.stock !== null) {
    return Number(product.value.stock) > 0;
  }
  if (product.value.quantity !== undefined && product.value.quantity !== null) {
    return Number(product.value.quantity) > 0;
  }
  return true;
});

// Rating & Reviews logic
const reviews = ref([]);

const displayReviews = computed(() => {
  return Array.isArray(reviews.value) ? reviews.value : [];
});

const computedRatingCount = computed(() => {
  const summary = product.value?.reviews_summary;
  if (summary?.count !== undefined || summary?.total !== undefined || summary?.total_reviews !== undefined) {
    return Number(summary.count ?? summary.total ?? summary.total_reviews) || 0;
  }
  if (Array.isArray(reviews.value) && reviews.value.length > 0) {
    return reviews.value.length;
  }
  return 0;
});

const computedAverageRating = computed(() => {
  const summary = product.value?.reviews_summary;
  if (summary?.average !== undefined || summary?.average_rating !== undefined) {
    return Number(summary.average ?? summary.average_rating) || 0;
  }
  if (product.value?.rating !== undefined && product.value?.rating !== null) {
    return Number(product.value.rating) || 0;
  }
  if (Array.isArray(reviews.value) && reviews.value.length > 0) {
    const sum = reviews.value.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    return Number((sum / reviews.value.length).toFixed(1));
  }
  return 0;
});

const getRatingPercentage = (star) => {
  if (Array.isArray(reviews.value) && reviews.value.length > 0) {
    const count = reviews.value.filter(r => Math.round(Number(r.rating) || 0) === star).length;
    return Math.round((count / reviews.value.length) * 100);
  }
  return 0;
};

const fetchReviews = async (productId) => {
  try {
    const list = await productService.getProductReviews(productId);
    if (Array.isArray(list)) {
      reviews.value = list;
    }
  } catch (err) {
    console.warn('Reviews API info:', err?.message);
  }
};

const {
  productFeatures,
  installationItems,
  shippingItems,
  dynamicOverviewTitle,
  dynamicOverviewDesc,
  dynamicOverviewFeatures,
  specRows,
  colorOptions,
  selectedColorName,
  selectableAttributes,
  selectColor,
  selectAttribute,
  currentPrice,
} = useProductContent({
  product,
  locale,
  localized,
  selectedAttributes,
  getActiveOfferForProduct,
  calculatePriceWithOffer,
});

// Shown on the page only: the cart line keeps currentPrice (the price charged for the product on its own).
const bundleDeal = computed(() => (product.value ? getBundleDeal(product.value) : null));

const { isLightColor, isColorSpec, getSpecColorsList } = useProductVisuals(colorOptions);
const selectOption = (groupKey, optionId) => {
  variantSelection.value = chooseVariantOption(variantModel.value, variantSelection.value, groupKey, optionId);
  currentImageIndex.value = 0;
};

// «Select» in the product images popup: choose the variant that owns the picture.
const selectVariantById = (variantId) => {
  const variant = variantModel.value.variants.find((item) => String(item.id) === String(variantId));
  if (!variant) return;
  variantSelection.value = selectionOfVariant(variant);
  currentImageIndex.value = 0;
};

const isOptionInStock = (groupKey, optionId) => optionHasStock(variantModel.value, groupKey, optionId);

// The line is the chosen variant: its id is what the order carries, and each variant is its own cart line.
// `addons`: the extras ticked on the page (gift wrapping...), kept on the line as cart_addons.
const handleAddToCart = (addons = []) => {
  const payload = { ...product.value, ...(Array.isArray(addons) && addons.length ? { cart_addons: addons } : {}) };
  const variantId = payload.variant_id;
  cartState.addToCart(payload, quantity.value, variantModel.value.hasChoices && variantId ? { variant: variantId } : selectedAttributes.value);
};

const goToProduct = (p) => {
  router.push(`/product/${p.id}`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Fetch product data
// quiet: a background update of the product already on screen: no loading state, and the visitor keeps the
// variant and picture they chose (and the view is not reported again).
const fetchProduct = async (id, { quiet = false } = {}) => {
  productController?.abort();
  productController = new AbortController();
  const controller = productController;
  const sequence = ++productRequestSequence;
  if (!quiet) {
    loading.value = true;
    loadFailed.value = false;
    currentImageIndex.value = 0;
  }
  try {
    const pData = await productService.getProductById(id, { signal: controller.signal });
    if (controller.signal.aborted || sequence !== productRequestSequence) return;
    if (pData && typeof pData === 'object' && !Array.isArray(pData) && pData.id) {
      const keptSelection = quiet ? variantSelection.value : null;
      product.value = pData;
      const model = buildVariantModel(pData);
      if (quiet) {
        // Keep the visitor's choice while that variant still exists.
        const stillThere = model.variants.some((variant) => JSON.stringify(selectionOfVariant(variant)) === JSON.stringify(keptSelection));
        if (!stillThere) variantSelection.value = selectionOfVariant(defaultVariant(model));
        fetchRelated(product.value.category_id);
        return;
      }
      reviews.value = Array.isArray(pData.reviews) ? pData.reviews.map(normalizeSiteReview) : [];
      // The approved reviews list (GET /v1/website/products/{id}/reviews) replaces the embedded copy when it loads.
      if (pData.id) fetchReviews(pData.id);
      selectColor(colorOptions.value[0]?.name);
      // A link to a variant (/product/106: the 40-tablet pack) opens with that variant chosen; the product's own
      // id opens on its main variant.
      const requested = model.variants.find((variant) => String(variant.id) === String(id));
      variantSelection.value = selectionOfVariant(requested || defaultVariant(model));

      useSEO({
        title: localized(product.value, 'name'),
        description: localized(product.value, 'description') || (locale.value === 'ar' ? `اشتري ${localized(product.value, 'name')} من صيدليات الجبل، منتج أصلي ومرخص مع توصيل سريع.` : `Buy ${localized(product.value, 'name')} from Al-Jabal Pharmacies: a genuine, licensed product with fast delivery.`),
        keywords: locale.value === 'ar' ? `${localized(product.value, 'name')}, صيدليات الجبل, Dr. Jable, Jabel` : `${localized(product.value, 'name')}, Al-Jabal Pharmacies, Dr. Jable, Jabel`,
        image: getImageUrl(product.value.image, product.value.id)
      });

      resolveParentCategory(product.value);
      trackViewContent(product.value, currency.value);
      fetchRelated(product.value.category_id);
    } else {
      product.value = null;
      relatedProducts.value = [];
    }
  } catch (err) {
    if (isCancelledRequest(err) || controller.signal.aborted || sequence !== productRequestSequence) return;
    if (quiet) return; // the product on screen stays
    console.error('Failed to fetch product:', err);
    product.value = null;
    relatedProducts.value = [];
    loadFailed.value = isLoadFailure(err);
  } finally {
    if (sequence === productRequestSequence) loading.value = false;
  }
};

// A product in a sub-category shows its main category in the breadcrumb.
const resolveParentCategory = async (currentProduct) => {
  const parentId = currentProduct?.category?.parent_id;
  parentCategory.value = null;
  if (!parentId) return;
  try {
    const list = await productService.getCategories({ is_active: 1 });
    if (product.value?.id !== currentProduct.id) return;
    parentCategory.value = (Array.isArray(list) ? list : []).find((category) => String(category.id) === String(parentId)) || null;
  } catch {
    parentCategory.value = null;
  }
};

const fetchRelated = async (categoryId) => {
  try {
    // Related items come from the whole main category, so sibling sub-categories count too.
    const catId = product.value?.category?.parent_id || categoryId || product.value?.category_id || product.value?.category?.id;
    if (catId) {
      const res = await productService.getProducts({ category_id: catId, per_page: 8 });
      const list = res.items || [];
      const filtered = Array.isArray(list) ? list.filter(p => p.id !== product.value?.id).slice(0, 4) : [];
      relatedProducts.value = filtered;
    } else {
      relatedProducts.value = [];
    }
  } catch {
    relatedProducts.value = [];
  }
};

watch(() => route.params.id, (newId) => {
  if (newId) fetchProduct(newId);
});

// Rendered from the cached product at once; a newer copy from the background refresh updates it quietly.
useApiUpdates(['/v1/website/products'], () => (route.params.id ? fetchProduct(route.params.id, { quiet: true }) : null));

// Reviews submit logic
const reviewForm = ref({ rating: 5, comment: '' });
const isSubmittingReview = ref(false);
const reviewMessage = ref('');
const reviewStatus = ref('');
const user = computed(() => authState.user || (authState.token ? { logged_in: true } : null));

const canReview = computed(() => product.value?.can_make_review !== false);

const submitReview = async () => {
  isSubmittingReview.value = true;
  reviewMessage.value = '';
  try {
    await productService.submitReview(route.params.id, reviewForm.value);
    reviewStatus.value = 'success';
    reviewMessage.value = locale.value === 'ar'
      ? 'شكراً لك! تم إرسال تقييمك، وسيظهر على الموقع بعد مراجعته.'
      : 'Thank you! Your review was sent and will appear on the site once it is reviewed.';
    const reviewedId = product.value?.id || route.params.id;
    if (reviewedId) fetchReviews(reviewedId);
    setTimeout(() => {
      showAddReviewModal.value = false;
    }, 3000);
  } catch (error) {
    reviewStatus.value = 'error';
    const detail = JSON.stringify(error?.response?.data || {});
    const alreadyReviewed = error?.response?.status === 422 && /already submitted/i.test(detail);
    reviewMessage.value = alreadyReviewed
      ? (locale.value === 'ar' ? 'لقد قيّمت هذا المنتج من قبل، ولا يمكن إرسال تقييم ثانٍ.' : 'You have already reviewed this product.')
      : (locale.value === 'ar' ? 'حدث خطأ أثناء إرسال التقييم.' : 'Error submitting review.');
  } finally {
    isSubmittingReview.value = false;
  }
};

const openLoginModal = () => {
  showAddReviewModal.value = false;
  if (typeof window !== 'undefined' && typeof window.openAuthModal === 'function') {
    window.openAuthModal();
  }
};

const handleAddReviewClick = () => {
  if (user.value) {
    showAddReviewModal.value = true;
    return;
  }
  openLoginModal();
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString(locale.value === 'ar' ? 'ar-SA' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
};

onMounted(() => {
  fetchOffers();
  fetchSettings();
  if (route.params.id) {
    fetchProduct(route.params.id);
  } else {
    product.value = null;
    relatedProducts.value = [];
    loading.value = false;
  }
});

onUnmounted(() => {
  productController?.abort();
});
  // Related products: options are chosen in the dialog, like any other product card.
  const addToCart = (productToAdd) => addProductToCart(productToAdd);
  return {
    t, locale, parentCategory, product, relatedProducts, loading, loadFailed, fetchProduct, localized, localizedValue, allImages, currentImageIndex, handleImageError, openLightbox, showLightbox, lightboxIndex, closeLightbox, nextLightbox, prevLightbox, showShareModal, linkCopied, shareTo, copyLink, user, reviewForm, isSubmittingReview, reviewMessage, reviewStatus, openLoginModal, submitReview, showAddReviewModal, canReview, tabOptions, activeTab, computedRatingCount, computedAverageRating, formatPrice, currentPrice, bundleDeal, currency, riyalIcon, productFeatures, installationItems, shippingItems, colorOptions, selectedColorName, isLightColor, selectableAttributes, selectedAttributes, optionGroups, optionSelection, selectOption, isOptionInStock, variantModel, selectedVariant, variantImages, selectVariantById, isProductInStock, selectColor, selectAttribute, quantity, handleAddToCart, addToCart, goToProduct, dynamicOverviewTitle, dynamicOverviewDesc, dynamicOverviewFeatures, specRows, isColorSpec, getSpecColorsList, getRatingPercentage, displayReviews, formatDate, handleAddReviewClick
  };
}
