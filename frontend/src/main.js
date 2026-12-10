import { createApp } from 'vue';
import { createPinia } from 'pinia';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './assets/styles/main.scss';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import App from './App.vue';
import router from './router';
import { useAuthStore } from './stores/authStore';
import { useCartStore } from './stores/cartStore';
import { useWishlistStore } from './stores/wishlistStore';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);

// Restore session before the first navigation so route guards work after refresh.
const auth = useAuthStore();
auth.fetchMe().then(async () => {
  await useCartStore().fetchCart();
  await useWishlistStore().fetchWishlist();
  app.use(router);
  app.mount('#app');
});
