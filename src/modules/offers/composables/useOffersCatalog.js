import { ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLocalized } from '../../../composables/useLocalized';
import { useApiUpdates } from '../../../composables/useApiUpdates';
import { productService } from '../../product/services/productService';
import { matchesExtraFilters } from '../../../domain/product/productFilters';
import { offerProductsFrom } from '../../../domain/offers/offerProducts';

// The offers page: the offers that are running, each with its products.
export function useOffersCatalog() {
  const router = useRouter();
  const route = useRoute();
  const { currentLang, localized } = useLocalized();

  const offers = ref([]);
  const loading = ref(true);
  const failed = ref(false);
  const selectedOfferId = ref(null);
  const currentPage = ref(1);
  const perPage = ref(9);
  const sortBy = ref('relevant');

  // Filters
  const inStockOnly = ref(false);

  const currentOffer = computed(() => {
    if (!selectedOfferId.value) return null;
    return offers.value.find((offer) => String(offer.id) === String(selectedOfferId.value)) || null;
  });

  const offerProducts = (offer) => (offer?.products || []).filter((product) => product.is_active !== false);

  // "All offers" = every product that is in at least one offer, each counted once.
  const offeredProducts = computed(() => {
    const seen = new Map();
    offers.value.forEach((offer) => offerProducts(offer).forEach((product) => {
      if (!seen.has(String(product.id))) seen.set(String(product.id), product);
    }));
    return [...seen.values()];
  });

  const allProducts = offeredProducts;

  const getOfferCount = (offer) => offerProducts(offer).length;

  const priceOf = (product) => Number(product.sale_price) || Number(product.price) || 0;

  const filteredProducts = computed(() => {
    let list = currentOffer.value ? [...offerProducts(currentOffer.value)] : [...offeredProducts.value];
    list = list.filter((product) => matchesExtraFilters(product, { inStock: inStockOnly.value }));

    if (sortBy.value === 'price_asc') list.sort((a, b) => priceOf(a) - priceOf(b));
    else if (sortBy.value === 'price_desc') list.sort((a, b) => priceOf(b) - priceOf(a));
    else if (sortBy.value === 'newest') list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    return list;
  });

  const paginatedProducts = computed(() => {
    const start = (currentPage.value - 1) * perPage.value;
    return filteredProducts.value.slice(start, start + perPage.value);
  });

  const totalPages = computed(() => Math.ceil(filteredProducts.value.length / perPage.value) || 1);

  const selectOffer = (id) => {
    selectedOfferId.value = id;
    currentPage.value = 1;
    if (id) {
      router.replace({ query: { ...route.query, offer: id } });
    } else {
      const query = { ...route.query };
      delete query.offer;
      delete query.id;
      router.replace({ query });
    }
  };

  const goToProduct = (product) => {
    router.push(`/product/${product.id}`);
  };

  const changePage = (page) => {
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const resolveOfferFromQuery = () => {
    const queryOffer = route.query.offer || route.query.id;
    if (!queryOffer) return;
    const found = offers.value.find((offer) => String(offer.id) === String(queryOffer));
    if (found) selectedOfferId.value = found.id;
  };

  // `quiet`: a refresh behind what is already on screen, with no spinner and no error state.
  const fetchOffers = async ({ quiet = false } = {}) => {
    if (!quiet) loading.value = true;
    try {
      const list = await productService.getOffers();
      // The offer items carry a short copy of each product; the catalog has everything a product card shows.
      const catalog = list.length
        ? await productService.getProducts({ is_active: 1, per_page: 1000 }).then((result) => result.data || result.items || []).catch(() => [])
        : [];
      // A list entry without its products is read on its own; one that cannot be read is left out.
      const detailed = await Promise.allSettled(list.map((offer) => (offer.items.length ? offer : productService.getOffer(offer.id))));
      offers.value = detailed
        .map((result) => (result.status === 'fulfilled' ? { ...result.value, products: offerProductsFrom(result.value, catalog) } : null))
        .filter((offer) => offer && offer.products.length > 0);
      failed.value = false;
      resolveOfferFromQuery();
    } catch (err) {
      console.error('Failed to fetch offers from API:', err);
      if (!quiet) {
        offers.value = [];
        failed.value = true;
      }
    } finally {
      loading.value = false;
    }
  };

  // The page paints from the last visit's answer; when the fresh one differs (a new offer, a new price), show it.
  useApiUpdates(['/v1/website/offers', '/v1/website/products'], () => fetchOffers({ quiet: true }));

  watch(() => route.query.offer, () => {
    resolveOfferFromQuery();
  });

  return {
    currentLang,
    localized,
    offers,
    allProducts,
    loading,
    failed,
    selectedOfferId,
    currentPage,
    perPage,
    sortBy,
    inStockOnly,
    currentOffer,
    getOfferCount,
    offeredProducts,
    filteredProducts,
    paginatedProducts,
    totalPages,
    selectOffer,
    goToProduct,
    changePage,
    resolveOfferFromQuery,
    fetchOffers,
  };
}
