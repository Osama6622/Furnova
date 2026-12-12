import { createApp } from 'vue';
import { createPinia } from 'pinia';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './assets/styles/main.scss';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import App from './App.vue';
import router from './router';
import i18n from './i18n';
import { useAuthStore } from './stores/authStore';
import { useCartStore } from './stores/cartStore';
import { useWishlistStore } from './stores/wishlistStore';
import { useCurrencyStore } from './stores/currencyStore';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
app.use(i18n);

// Restore session before the first navigation so route guards work after refresh.
const auth = useAuthStore();
auth.fetchMe().then(async () => {
  await useCurrencyStore().fetchCurrencies();
  await useCartStore().fetchCart();
  await useWishlistStore().fetchWishlist();
  app.use(router);
  app.mount('#app');
});
