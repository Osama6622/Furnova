import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';

const routes = [
  {
    path: '/',
    component: () => import('@/layouts/StoreLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
      { path: 'products', name: 'products', component: () => import('@/views/ProductsView.vue') },
      { path: 'products/:slug', name: 'product', component: () => import('@/views/ProductDetailView.vue') },
      { path: 'cart', name: 'cart', component: () => import('@/views/CartView.vue') },
      { path: 'login', name: 'login', component: () => import('@/views/auth/LoginView.vue'), meta: { guestOnly: true } },
      { path: 'register', name: 'register', component: () => import('@/views/auth/RegisterView.vue'), meta: { guestOnly: true } },
      { path: 'forgot-password', name: 'forgot-password', component: () => import('@/views/auth/ForgotPasswordView.vue') },
      { path: 'reset-password', name: 'reset-password', component: () => import('@/views/auth/ResetPasswordView.vue') },
      { path: 'checkout', name: 'checkout', component: () => import('@/views/CheckoutView.vue'), meta: { requiresAuth: true } },
      {
        path: 'order-confirmation/:id',
        name: 'order-confirmation',
        component: () => import('@/views/OrderConfirmationView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: 'account',
        component: () => import('@/views/account/AccountLayout.vue'),
        meta: { requiresAuth: true },
        children: [
          { path: '', name: 'account', component: () => import('@/views/account/ProfileView.vue') },
          { path: 'addresses', name: 'account-addresses', component: () => import('@/views/account/AddressesView.vue') },
          { path: 'orders', name: 'account-orders', component: () => import('@/views/account/OrdersView.vue') },
          { path: 'orders/:id', name: 'account-order', component: () => import('@/views/account/OrderDetailView.vue') },
          { path: 'wishlist', name: 'account-wishlist', component: () => import('@/views/account/WishlistView.vue') },
          { path: 'password', name: 'account-password', component: () => import('@/views/account/PasswordView.vue') },
        ],
      },
      { path: ':pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
    ],
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      { path: '', name: 'admin-dashboard', component: () => import('@/views/admin/DashboardView.vue') },
      { path: 'products', name: 'admin-products', component: () => import('@/views/admin/AdminProductsView.vue') },
      { path: 'categories', name: 'admin-categories', component: () => import('@/views/admin/AdminCategoriesView.vue') },
      { path: 'orders', name: 'admin-orders', component: () => import('@/views/admin/AdminOrdersView.vue') },
      { path: 'customers', name: 'admin-customers', component: () => import('@/views/admin/AdminCustomersView.vue') },
      { path: 'coupons', name: 'admin-coupons', component: () => import('@/views/admin/AdminCouponsView.vue') },
      { path: 'currencies', name: 'admin-currencies', component: () => import('@/views/admin/AdminCurrenciesView.vue') },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0, behavior: 'smooth' }),
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.requiresAdmin && !auth.isAdmin) {
    return { name: 'home' };
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: auth.isAdmin ? 'admin-dashboard' : 'home' };
  }
});

export default router;
