import { cartState } from './cart';
import router from '../router';
import { productService } from '../modules/product/services/productService';
import { applyVariant, buildVariantModel, defaultVariant } from '../domain/product/productVariants';

// "Add to cart" from a product card (home, products, offers, wishlist, related).
// There is no pop-up: a product with variants to choose from (colour, size, pack...) opens its own page, where
// the options are chosen in place; a product with a single variant is added at once.
// (The file keeps its name because the cards import addProductToCart from here.)

export const addProductToCart = async (product, quantity = 1) => {
  if (!product) return;
  let full = product;
  // Cards carry only the main variant; the product endpoint lists all of them.
  if (!Array.isArray(product.variants)) {
    try {
      full = (await productService.getProductById(product.id)) || product;
    } catch {
      // Added as the card shows it.
    }
  }

  const model = buildVariantModel(full);
  if (model.hasChoices) {
    router.push(`/product/${product.id}`);
    return;
  }
  const variant = defaultVariant(model);
  cartState.addToCart(variant ? applyVariant({ ...product, ...full }, variant, model) : product, quantity);
};
