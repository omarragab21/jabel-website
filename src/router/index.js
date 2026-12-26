import { createRouter, createWebHistory } from 'vue-router';
import { openCouponFromLink } from '../store/couponDialog';
import WebsiteLayout from '../components/WebsiteLayout.vue';
import NotFoundView from '../views/NotFoundView.vue';
import { getCustomerToken } from '../utils/customerSession.js';
import { trackPageView } from '../utils/metaPixel.js';

const routes = [
  {
    path: '/',
    component: WebsiteLayout,
    children: [
      { path: '', name: 'Home', component: () => import('../modules/home/views/HomeView.vue') },
      { path: 'products', name: 'StoreProducts', component: () => import('../modules/product/views/ProductsView.vue') },
      { path: 'brands', name: 'Brands', component: () => import('../modules/brand/views/BrandsView.vue') },
      { path: 'offers', name: 'Offers', component: () => import('../modules/offers/views/OffersView.vue') },
      // The old name of the offers page (links in earlier notifications and bookmarks).
      { path: 'bundles', redirect: (to) => ({ path: '/offers', query: to.query }) },
      { path: 'cart', name: 'Cart', component: () => import('../modules/cart/views/CartView.vue') },
      // The wishlist is a tab of the profile page.
      { path: 'wishlist', name: 'Wishlist', redirect: { path: '/profile', query: { tab: 'wishlist' } } },
      { path: 'checkout', name: 'Checkout', component: () => import('../modules/checkout/views/CheckoutView.vue'), meta: { requiresCustomerAuth: true } },
      { path: 'payment/success', name: 'PaymentSuccess', component: () => import('../modules/payment/views/PaymentSuccessView.vue'), meta: { requiresCustomerAuth: true } },
      { path: 'payment/failure', name: 'PaymentFailure', component: () => import('../modules/payment/views/PaymentFailureView.vue'), meta: { requiresCustomerAuth: true } },
      { path: 'about', name: 'About', component: () => import('../modules/about/views/AboutView.vue') },
      { path: 'contact', name: 'Contact', component: () => import('../modules/contact/views/ContactView.vue') },
      { path: 'product/:id', name: 'ProductDetail', component: () => import('../modules/product/views/ProductDetailView.vue') },
      { path: 'profile', name: 'Profile', component: () => import('../modules/profile/views/ProfileView.vue'), meta: { requiresCustomerAuth: true } },
      { path: 'invoice/:id', name: 'Invoice', component: () => import('../modules/invoice/views/InvoiceView.vue'), meta: { requiresCustomerAuth: true } },
      { path: 'privacy-policy', name: 'PrivacyPolicy', component: () => import('../modules/privacy/views/PrivacyPolicyView.vue') },
      { path: 'privacy', name: 'Privacy', component: () => import('../modules/privacy/views/PrivacyPolicyView.vue') },
      { path: 'page/privacy', name: 'PagePrivacy', component: () => import('../modules/privacy/views/PrivacyPolicyView.vue') },
      { path: 'page/privacy-policy', name: 'PagePrivacyPolicy', component: () => import('../modules/privacy/views/PrivacyPolicyView.vue') },
      { path: 'terms', name: 'Terms', component: () => import('../modules/terms/views/TermsView.vue') },
      { path: 'terms-and-conditions', name: 'TermsAndConditions', component: () => import('../modules/terms/views/TermsView.vue') },
      { path: 'page/terms', name: 'PageTerms', component: () => import('../modules/terms/views/TermsView.vue') },
      { path: 'page/terms-and-conditions', name: 'PageTermsAndConditions', component: () => import('../modules/terms/views/TermsView.vue') },
      { path: 'returns-policy', name: 'ReturnsPolicy', component: () => import('../modules/legal/views/InfoPageView.vue'), meta: { legalPage: 'returns' } },
      { path: 'returns', name: 'Returns', component: () => import('../modules/legal/views/InfoPageView.vue'), meta: { legalPage: 'returns' } },
      { path: 'page/returns', name: 'PageReturns', component: () => import('../modules/legal/views/InfoPageView.vue'), meta: { legalPage: 'returns' } },
      { path: 'page/returns-policy', name: 'PageReturnsPolicy', component: () => import('../modules/legal/views/InfoPageView.vue'), meta: { legalPage: 'returns' } },
      { path: 'faq', name: 'Faq', component: () => import('../modules/legal/views/InfoPageView.vue'), meta: { legalPage: 'faq' } },
      { path: 'page/faq', name: 'PageFaq', component: () => import('../modules/legal/views/InfoPageView.vue'), meta: { legalPage: 'faq' } },
      // المدونة (written in the dashboard). Must stay above the ':slug' catch-all below.
      { path: 'blog', name: 'Blog', component: () => import('../modules/blog/views/BlogListView.vue') },
      { path: 'blog/:slug', name: 'BlogPost', component: () => import('../modules/blog/views/BlogPostView.vue') },
      // الوظائف (written in the dashboard). Above ':slug' too.
      { path: 'careers', name: 'Careers', component: () => import('../modules/careers/views/CareersView.vue') },
      { path: 'page/:id', name: 'Page', component: () => import('../modules/dynamic/views/DynamicPageView.vue') },
      { path: ':slug', name: 'DynamicPage', component: () => import('../modules/dynamic/views/DynamicPageView.vue') },
      { path: 'admin', name: 'WebsiteAdminBlocked', component: NotFoundView },
      { path: 'admin/:pathMatch(.*)*', name: 'WebsiteAdminBlockedChild', component: NotFoundView },
      { path: ':pathMatch(.*)*', name: 'WebsiteNotFound', component: NotFoundView },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    return savedPosition || { top: 0, behavior: 'smooth' };
  },
});

// A page whose script file cannot be fetched (offline, on a page never opened online) leaves the customer where they
// were; the offline notice says why and offers to try again, instead of a silent dead link.
const CHUNK_FAILED = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError/i;
router.onError((error, to) => {
  if (!CHUNK_FAILED.test(String(error?.message || error))) return;
  window.dispatchEvent(new CustomEvent('jb:page-unavailable', { detail: { path: to?.fullPath || '' } }));
});

router.beforeEach((to, from, next) => {
  const requiresCustomerAuth = to.matched.some(record => record.meta.requiresCustomerAuth);
  if (requiresCustomerAuth && !getCustomerToken()) {
    next({ path: '/', query: { openAuth: 'true', redirect: to.fullPath } });
  } else {
    next();
  }
});

router.afterEach((to) => {
  trackPageView({
    page_path: to.fullPath,
    page_title: to.name ? String(to.name) : document.title,
  });
});

// A discount-code link opened from outside the page (e.g. a system notification): show the copy-code dialog.
router.afterEach((to) => {
  if (to.query.coupon && openCouponFromLink(to.fullPath)) {
    router.replace({ path: to.path, hash: to.hash }).catch(() => {});
  }
});

export default router;
