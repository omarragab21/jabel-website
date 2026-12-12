import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { productService } from '../../product/services/productService';
import { brandDescription, brandName, brandProductsLink } from '../../../domain/brand/siteBrand';
import { productCountText } from '../../../utils/productCount';

// The store's brands for the home strip and the brands page: loaded once per mount, kept on failure
// (a failed refresh never empties a list that is already on screen).
export function useBrands({ featuredOnly = false } = {}) {
  const { locale } = useI18n();
  const rawBrands = ref([]);
  const brandsLoading = ref(true);
  const brandsFailed = ref(false);

  const displayBrands = computed(() => rawBrands.value.map((brand) => ({
    id: brand.id,
    name: brandName(brand, locale.value),
    description: brandDescription(brand, locale.value),
    logo: brand.logo,
    featured: brand.is_featured,
    productsCount: brand.products_count,
    countText: productCountText(brand.products_count, locale.value),
    link: brandProductsLink(brand),
  })));

  const fetchBrands = async (options = {}) => {
    if (!options.refresh) brandsLoading.value = true;
    brandsFailed.value = false;
    try {
      const params = { with_products_only: 1, per_page: 50 };
      let list = await productService.getBrandsWithProductCounts(featuredOnly ? { ...params, is_featured: 1 } : params, options);
      // Nothing picked as featured yet: the home strip shows the brands that have products instead of staying empty.
      if (featuredOnly && !list.length) list = await productService.getBrandsWithProductCounts(params, options);
      rawBrands.value = Array.isArray(list) ? list : [];
    } catch (error) {
      console.error('Failed to fetch brands:', error);
      if (!options.refresh) rawBrands.value = [];
      brandsFailed.value = true;
    } finally {
      brandsLoading.value = false;
    }
  };

  return { rawBrands, displayBrands, brandsLoading, brandsFailed, fetchBrands };
}
