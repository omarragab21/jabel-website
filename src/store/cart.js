import { lineAddons } from '../domain/cart/cartAddons.js';
import { reactive, computed } from 'vue';
import api from '../config/axios';
import { productService } from '../modules/product/services/productService';
import { getCheckoutOwner } from '../utils/checkoutSafety';
import { trackAddToCart, trackEvent } from '../utils/metaPixel';
import { getCustomerToken } from '../utils/customerSession.js';
import { createCartItemKey, hydrateCartLine, normalizeCartItems } from '../domain/cart/cartItem';
import { applyVariant, buildVariantModel, defaultVariant } from '../domain/product/productVariants';
import { normalizeSiteProduct } from '../services/siteDataMappers';
import { useDialog } from '../composables/useDialog';
import { pickText } from '../utils/localeText.js';
import { quantityInCart, stockLimit, stockLimitMessage } from '../domain/cart/cartStock.js';
import { ITEM_NOTE_MAX, ORDER_NOTE_MAX, cleanNote } from '../domain/cart/cartNotes.js';

// Per-token localStorage keys (shared-preferences style)
// Using the customer token guarantees the same cart is loaded even if authState.user
// hasn't been restored yet when this module first runs.

const getCartKey = () => {
  const token = getCustomerToken();
  return token ? `cart_${token}` : 'cart_guest';
};

const getWishlistKey = () => {
  const token = getCustomerToken();
  return token ? `wishlist_${token}` : 'wishlist_guest';
};

// Load with fallback to legacy keys ('cart' / 'wishlist') so existing carts
// saved before the per-token keys were introduced are migrated, not lost.
const parseStoredList = (raw, key) => {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch (_) {
    localStorage.removeItem(key);
    return [];
  }
};

const loadWithMigration = (key, legacyKey) => {
  const raw = localStorage.getItem(key);
  if (raw) return parseStoredList(raw, key);
  const legacy = localStorage.getItem(legacyKey);
  if (legacy) {
    localStorage.setItem(key, legacy);
    localStorage.removeItem(legacyKey);
    return parseStoredList(legacy, key);
  }
  return [];
};

const loadCart = () => {
  return normalizeCartItems(loadWithMigration(getCartKey(), 'cart'));
};
const loadWishlist = () => loadWithMigration(getWishlistKey(), 'wishlist');
// The note for the whole order is kept next to the cart it belongs to (same account key).
const getOrderNoteKey = () => `${getCartKey()}_note`;
const loadOrderNote = () => {
  try { return localStorage.getItem(getOrderNoteKey()) || ''; } catch { return ''; }
};

const extractList = (payload) => {
  const body = payload?.data ?? payload;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.items)) return body.items;
  return [];
};

const wishlistProduct = (entry) => {
  const nestedProduct = entry?.product || entry?.product_item;
  const product = nestedProduct || (entry?.product_id !== undefined
    ? { ...entry, id: entry.product_id }
    : entry);
  if (!product || product.id === undefined) return null;
  return {
    ...normalizeSiteProduct(product),
    wishlist_id: entry?.id,
  };
};

export const cartState = reactive({
  items: loadCart(),
  orderNote: loadOrderNote(),
  wishlist: loadWishlist(),
  lastAddedProduct: null,
  showModal: false,

  // True when `wanted` more pieces still fit in the stock; otherwise the customer is told why not.
  canAdd(product, wanted = 1) {
    const inCart = quantityInCart(this.items, product);
    const limit = stockLimit(product);
    if (inCart + wanted <= limit) return true;
    this.warnStock(limit, inCart);
    return false;
  },

  warnStock(limit, inCart = 0) {
    const message = stockLimitMessage(limit, inCart);
    // A "added to cart" pop-up still on screen would cover the warning.
    this.closeModal();
    useDialog().alert(pickText(message.ar, message.en), { type: 'warning', title: pickText('الكمية المتاحة', 'Available quantity') });
  },

  // Simple methods
  addToCart(product, quantity = 1, selectedAttributes = null) {
    const safeQuantity = Math.min(999, Math.max(1, Math.floor(Number(quantity) || 1)));
    
    // Normalize attributes
    const attrs = selectedAttributes && typeof selectedAttributes === 'object' && Object.keys(selectedAttributes).length > 0
      ? { ...selectedAttributes }
      : (product.selectedAttributes && typeof product.selectedAttributes === 'object' && Object.keys(product.selectedAttributes).length > 0
        ? { ...product.selectedAttributes }
        : null);

    if (!this.canAdd(product, safeQuantity)) return false;

    const itemKey = createCartItemKey(product.id, attrs);
    // Add-ons chosen on the product page (gift wrapping...). The line of a variant is one line for the order API, so
    // a new choice replaces the line's add-ons; adding again without choosing keeps the ones it has.
    const chosenAddons = lineAddons(product);

    const existing = this.items.find(item => {
      if (itemKey && item.cart_item_key) {
        return item.cart_item_key === itemKey;
      }
      if (!itemKey && !item.cart_item_key) {
        return item.id === product.id;
      }
      return false;
    });

    if (existing) {
      const keptAddons = lineAddons(existing);
      Object.assign(existing, { ...product, quantity: existing.quantity });
      if (chosenAddons.length) existing.cart_addons = chosenAddons;
      else if (keptAddons.length) existing.cart_addons = keptAddons;
      else delete existing.cart_addons;
      if (attrs) existing.selectedAttributes = attrs;
      if (itemKey) existing.cart_item_key = itemKey;
      existing.quantity = Math.min(999, existing.quantity + safeQuantity);
    } else {
      const newItem = {
        ...product,
        quantity: safeQuantity,
      };
      if (attrs) newItem.selectedAttributes = attrs;
      if (itemKey) newItem.cart_item_key = itemKey;
      if (!lineAddons(newItem).length) delete newItem.cart_addons;
      this.items.push(newItem);
    }
    if (this._modalTimer) {
      clearTimeout(this._modalTimer);
      this._modalTimer = null;
    }
    this.lastAddedProduct = product;
    this.showModal = true;
    this.save();
    
    // Meta Pixel AddToCart Event
    trackAddToCart(product, safeQuantity);

    this._modalTimer = setTimeout(() => {
      this.showModal = false;
      this._modalTimer = null;
    }, 4500);
    return true;
  },

  // The add-ons of one line (ticked or changed in the cart); an empty list takes them all off.
  setLineAddons(identifier, addons = []) {
    const item = this.items.find((line) => line.cart_item_key === identifier || line.id === identifier);
    if (!item) return;
    const chosen = (Array.isArray(addons) ? addons : []).filter((addon) => addon && Number.isInteger(Number(addon.id)));
    if (chosen.length) item.cart_addons = chosen;
    else delete item.cart_addons;
    this.save();
  },

  closeModal() {
    this.showModal = false;
    if (this._modalTimer) {
      clearTimeout(this._modalTimer);
      this._modalTimer = null;
    }
  },

  removeFromCart(identifier) {
    // If identifier matches cart_item_key, remove only that variant. Otherwise remove by product id.
    const hasKeyMatch = this.items.some(item => item.cart_item_key === identifier);
    if (hasKeyMatch) {
      this.items = this.items.filter(item => item.cart_item_key !== identifier);
    } else {
      this.items = this.items.filter(item => item.id !== identifier);
    }
    this.save();
  },

  /** The customer's note on one cart line (empty removes it). */
  setItemNote(identifier, note) {
    const item = this.items.find(i => i.cart_item_key === identifier || i.id === identifier);
    if (!item) return;
    const text = cleanNote(note, ITEM_NOTE_MAX);
    if (text) item.note = text;
    else delete item.note;
    this.saveCart();
  },

  /** The customer's note for the whole order. */
  setOrderNote(note) {
    this.orderNote = String(note ?? '').slice(0, ORDER_NOTE_MAX);
    const text = cleanNote(this.orderNote, ORDER_NOTE_MAX);
    if (text) localStorage.setItem(getOrderNoteKey(), text);
    else localStorage.removeItem(getOrderNoteKey());
  },

  updateQuantity(identifier, quantity) {
    const item = this.items.find(i => i.cart_item_key === identifier || i.id === identifier);
    if (item) {
      const next = Math.min(999, Math.max(1, Math.floor(Number(quantity) || 1)));
      // Only raising is limited: a line that is already over the stock can still be lowered.
      if (next > item.quantity) {
        const others = quantityInCart(this.items, item) - item.quantity;
        const limit = stockLimit(item);
        if (others + next > limit) {
          this.warnStock(limit);
          return;
        }
      }
      item.quantity = next;
      this.save();
    }
  },

  async refreshCartItems() {
    if (!this.items.length) return;

    const ownerToken = getCustomerToken() || 'guest';
    const snapshotItems = this.items.map(item => ({ ...item }));

    try {
      const latestProducts = await Promise.all(
        snapshotItems.map(async (item) => {
          try {
            // Prices and stock decide what the customer pays: always ask the API.
            const product = await productService.getProductById(item.id, { cache: false });
            // A successful response with no product is not proof that the
            // product was deleted. Only an explicit 404 should mark it
            // unavailable so transient/odd API payloads do not block checkout.
            return { product, unavailable: false };
          } catch (error) {
            // Only a confirmed 404 means the product was removed. Temporary
            // network/API failures must not disable checkout by accident.
            return {
              product: null,
              unavailable: Number(error?.response?.status) === 404,
            };
          }
        })
      );

      // A request started for one account must never hydrate another account's cart.
      const currentToken = getCustomerToken() || 'guest';
      if (currentToken !== ownerToken) return;

      // Hydrate the cart as it is NOW, not as it was when the request started:
      // lines added, removed or re-quantified while the products were loading
      // must survive the refresh.
      const refreshed = new Map();
      snapshotItems.forEach((item, index) => {
        const result = latestProducts[index];
        const key = item.cart_item_key || `id:${item.id}`;
        if (result?.product) refreshed.set(key, { product: result.product, unavailable: false });
        else if (result?.unavailable) refreshed.set(key, { product: null, unavailable: true });
      });
      this.items = this.items.map((item) => {
        const latest = refreshed.get(item.cart_item_key || `id:${item.id}`);
        if (!latest) return item;
        if (latest.unavailable) return { ...item, unavailable: true };

        // The line is a variant: refresh it with that variant's current price, offer and stock (see hydrateCartLine).
        return hydrateCartLine(item, latest.product, { buildVariantModel, applyVariant, defaultVariant });
      });
      this.save();
    } catch (err) {
      console.error('Cart refresh failed', err);
    }
  },

  async toggleWishlist(product) {
    const token = getCustomerToken();
    if (!token) {
      // User is not logged in, trigger auth modal
      if (window.openAuthModal) {
        window.openAuthModal();
      }
      return;
    }

    const index = this.wishlist.findIndex(item => Number(item.id) === Number(product.id));
    const wasInWishlist = index > -1;
    const previousWishlist = [...this.wishlist];
    if (index > -1) {
      this.wishlist.splice(index, 1);
    } else {
      this.wishlist.push(product);
      // Meta Pixel AddToWishlist Event
      trackEvent('AddToWishlist', {
        content_name: product.name || product.arabic_name || product.english_name || '',
        content_ids: [String(product.id || '')],
        content_type: 'product',
        value: parseFloat(product.sale_price || product.price || 0),
        currency: 'JOD',
      });
    }
    this.save();

    // Sync with the Tijara wishlist API. The UI is optimistic, but rolls back
    // when the server rejects the change so local and remote state do not drift.
    try {
      if (wasInWishlist) {
        await api.delete(`/v1/website/wishlists/${encodeURIComponent(product.id)}`, {
          data: { product_id: product.id },
        });
      } else {
        await api.post('/v1/website/wishlists/toggle', { product_id: product.id });
      }
      await this.syncWishlistFromBackend();
    } catch (err) {
      this.wishlist = previousWishlist;
      this.saveWishlist();
      console.error('Wishlist sync failed', err);
      // The heart went back to its old state; say why, instead of failing silently.
      useDialog().alert(
        wasInWishlist
          ? pickText('تعذّر إزالة المنتج من المفضلة. حاول مرة أخرى لاحقاً.', 'Could not remove the product from your wishlist. Please try again later.')
          : pickText('تعذّرت إضافة المنتج إلى المفضلة. حاول مرة أخرى لاحقاً.', 'Could not add the product to your wishlist. Please try again later.'),
        { type: 'error', title: pickText('المفضلة', 'Wishlist') },
      );
    }
  },

  async syncWishlistFromBackend() {
    const token = getCustomerToken();
    // mockAuth is a local preview token, not a backend customer credential.
    // Do not send it to the wishlist endpoint, which responds with 500.
    if (!token || token === 'preview_token' || typeof window === 'undefined' || !window.document || !window.location?.origin) return;
    try {
      const response = await api.get('/v1/website/wishlists');
      const remote = extractList(response).map(wishlistProduct).filter(Boolean);
      this.wishlist = remote;
      this.saveWishlist();
    } catch (err) {
      console.error('Wishlist load failed', err);
    }
  },

  // Wishlist entries are snapshots. Reload each product from the API so its image,
  // name and price are exactly what the product cards show (and what the admin set).
  async hydrateWishlist() {
    await this.syncWishlistFromBackend();
    const snapshot = [...this.wishlist];
    if (!snapshot.length) return;
    const fresh = await Promise.all(snapshot.map(async (item) => {
      try {
        const product = await productService.getProductById(item.id);
        return product ? { ...item, ...product, wishlist_id: item.wishlist_id } : item;
      } catch (_) {
        return item;
      }
    }));
    // The list may have changed (item removed) while the requests were running.
    const stillWanted = new Set(this.wishlist.map((item) => String(item.id)));
    this.wishlist = fresh.filter((item) => stillWanted.has(String(item.id)));
    this.saveWishlist();
  },

  isInWishlist(productId) {
    return this.wishlist.some(item => String(item.id) === String(productId));
  },

  save() {
    this.saveCart();
    this.saveWishlist();
  },

  saveCart() {
    localStorage.setItem(getCartKey(), JSON.stringify(this.items));
  },

  saveWishlist() {
    localStorage.setItem(getWishlistKey(), JSON.stringify(this.wishlist));
  },

  clearCart() {
    localStorage.removeItem(getCartKey());
    localStorage.removeItem(getOrderNoteKey());
    this.items = [];
    this.orderNote = '';
  },

  clearWishlist() {
    localStorage.removeItem(getWishlistKey());
    this.wishlist = [];
  },

  // Remove only the quantities included in the confirmed order. This keeps
  // products added in another tab while checkout was processing. Always use
  // the latest persisted cart because this tab's reactive snapshot may be
  // stale when another tab has changed the cart.
  removePurchasedItems(purchasedItems = [], { expectedOwner = null } = {}) {
    if (expectedOwner && getCheckoutOwner(localStorage) !== expectedOwner) {
      throw new Error('Checkout owner changed before cart cleanup');
    }
    const purchasedQuantities = new Map();
    for (const purchasedItem of purchasedItems) {
      const productId = purchasedItem?.product_id ?? purchasedItem?.id;
      const quantity = Math.max(0, Number(purchasedItem?.quantity) || 0);
      if (productId === null || productId === undefined || quantity <= 0) continue;
      const normalizedProductId = String(productId);
      purchasedQuantities.set(
        normalizedProductId,
        (purchasedQuantities.get(normalizedProductId) || 0) + quantity
      );
    }

    const latestPersistedItems = loadCart();
    // An order item may cover several lines of one product (one per option
    // choice), so its quantity is consumed line by line.
    this.items = latestPersistedItems.flatMap((item) => {
      const variantKey = item.variant_id !== undefined && item.variant_id !== null ? String(item.variant_id) : null;
      const productKey = variantKey && purchasedQuantities.has(variantKey)
        ? variantKey
        : String(item.id);
      const purchasedQuantity = purchasedQuantities.get(productKey) || 0;
      if (purchasedQuantity <= 0) return [item];
      const lineQuantity = Number(item.quantity) || 0;
      purchasedQuantities.set(productKey, Math.max(0, purchasedQuantity - lineQuantity));
      const remainingQuantity = lineQuantity - purchasedQuantity;
      return remainingQuantity > 0 ? [{ ...item, quantity: remainingQuantity }] : [];
    });
    this.saveCart();
    // The order note went with the placed order.
    this.setOrderNote('');
  },

  clear() {
    this.clearCart();
    this.clearWishlist();
  },

  // Reload cart/wishlist from storage using the current token key.
  // Called when auth state changes (login/logout/init).
  syncWithToken() {
    this.items = loadCart();
    this.orderNote = loadOrderNote();
    this.wishlist = loadWishlist();
    if (typeof window !== 'undefined' && window.document) {
      void this.syncWishlistFromBackend();
    }
  },

  // Merge the guest cart into the authenticated customer's cart on login.
  migrateToToken(token) {
    if (!token) return;
    const guestCart = normalizeCartItems(loadWithMigration('cart_guest', 'cart'));
    const tokenCartKey = `cart_${token}`;
    const tokenCart = parseStoredList(localStorage.getItem(tokenCartKey), tokenCartKey);
    if (guestCart.length) {
      const merged = normalizeCartItems(tokenCart);
      guestCart.forEach((guestItem) => {
        const key = guestItem.cart_item_key || `id:${guestItem.id}`;
        const existing = merged.find((item) => (item.cart_item_key || `id:${item.id}`) === key);
        if (existing) {
          // The two carts together must not pass the stock (and never less than the account already had).
          const total = Math.min(999, existing.quantity + guestItem.quantity);
          existing.quantity = Math.max(existing.quantity, Math.min(total, stockLimit(guestItem)));
          if (!existing.note && guestItem.note) existing.note = guestItem.note;
        } else merged.push(guestItem);
      });
      localStorage.setItem(tokenCartKey, JSON.stringify(merged));
    }
    // A note written as a guest follows the cart into the account (unless the account has its own).
    const guestNote = localStorage.getItem('cart_guest_note');
    if (guestNote && !localStorage.getItem(`${tokenCartKey}_note`)) localStorage.setItem(`${tokenCartKey}_note`, guestNote);
    localStorage.removeItem('cart_guest_note');
    const guestWishlist = parseStoredList(localStorage.getItem('wishlist_guest'), 'wishlist_guest');
    const tokenWishlistKey = `wishlist_${token}`;
    if (guestWishlist.length && !localStorage.getItem(tokenWishlistKey)) {
      localStorage.setItem(tokenWishlistKey, JSON.stringify(guestWishlist));
    }
    localStorage.removeItem('cart_guest');
    localStorage.removeItem('wishlist_guest');
  }
});

// Computed properties (safer as separate exports)
export const cartSubtotal = computed(() => {
  return cartState.items.reduce((sum, item) => {
    const price = parseFloat(item.price) || 0;
    const discount = parseFloat(item.discount) || 0;
    return sum + (price - discount) * item.quantity;
  }, 0);
});

export const cartTotal = computed(() => {
  return cartSubtotal.value;
});

export const cartCount = computed(() => {
  return cartState.items.length;
});

export const wishlistCount = computed(() => {
  return cartState.wishlist.length;
});

// For convenience, add them to cartState as well (reactive proxies)
Object.defineProperty(cartState, 'subtotal', { get: () => cartSubtotal.value });
Object.defineProperty(cartState, 'total', { get: () => cartTotal.value });
Object.defineProperty(cartState, 'count', { get: () => cartCount.value });
Object.defineProperty(cartState, 'wishlistCount', { get: () => wishlistCount.value });
