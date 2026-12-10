<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { useToastStore } from '@/stores/toastStore';

const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const wishlist = useWishlistStore();
const categoriesStore = useCategoriesStore();
const toast = useToastStore();

const search = ref('');
const menuOpen = ref(false);

onMounted(() => {
  categoriesStore.fetchCategories().catch(() => {});
});

const categories = computed(() => categoriesStore.categories);

function submitSearch() {
  const q = search.value.trim();
  menuOpen.value = false;
  router.push({ name: 'products', query: q ? { search: q } : {} });
}

async function logout() {
  await auth.logout();
  cart.clearLocalState();
  wishlist.clearLocal();
  await cart.fetchCart();
  toast.info('You have been signed out.');
  router.push({ name: 'home' });
}
</script>

<template>
  <header class="bg-white border-bottom sticky-top" style="border-color: var(--furnova-border) !important">
    <nav class="container py-3 d-flex align-items-center gap-3">
      <button class="btn p-0 d-lg-none fs-3" aria-label="Menu" @click="menuOpen = !menuOpen">
        <i class="bi" :class="menuOpen ? 'bi-x-lg' : 'bi-list'"></i>
      </button>

      <router-link to="/" class="text-decoration-none d-flex align-items-center gap-2" @click="menuOpen = false">
        <span
          class="d-inline-flex align-items-center justify-content-center rounded-2 text-white fw-bold font-serif"
          style="width: 34px; height: 34px; background: var(--furnova-primary); font-size: 1.3rem"
        >F</span>
        <span class="font-serif fs-3 fw-bold text-dark" style="letter-spacing: 0.04em">Furnova</span>
      </router-link>

      <form class="flex-grow-1 mx-lg-4 d-none d-lg-block" style="max-width: 520px" role="search" @submit.prevent="submitSearch">
        <div class="input-group">
          <input v-model="search" type="search" class="form-control border-end-0" placeholder="Search sofas, tables, lighting…" aria-label="Search products" />
          <button class="btn btn-furnova" type="submit" aria-label="Search"><i class="bi bi-search"></i></button>
        </div>
      </form>

      <div class="ms-auto d-flex align-items-center gap-1 gap-md-2">
        <div v-if="auth.isAuthenticated" class="dropdown">
          <button class="btn btn-light rounded-pill px-3 dropdown-toggle d-flex align-items-center gap-2" data-bs-toggle="dropdown">
            <i class="bi bi-person-circle fs-5"></i>
            <span class="d-none d-md-inline small">{{ auth.user.firstName }}</span>
          </button>
          <ul class="dropdown-menu dropdown-menu-end shadow border-0">
            <li><router-link class="dropdown-item" to="/account">My Account</router-link></li>
            <li><router-link class="dropdown-item" to="/account/orders">My Orders</router-link></li>
            <li><router-link class="dropdown-item" to="/account/wishlist">Wishlist</router-link></li>
            <li v-if="auth.isAdmin"><router-link class="dropdown-item" to="/admin">Admin Dashboard</router-link></li>
            <li><hr class="dropdown-divider" /></li>
            <li><button class="dropdown-item text-danger" @click="logout">Sign out</button></li>
          </ul>
        </div>
        <router-link v-else to="/login" class="btn btn-light rounded-pill px-3 small">
          <i class="bi bi-person me-1"></i><span class="d-none d-md-inline">Sign in</span>
        </router-link>

        <router-link to="/account/wishlist" class="btn btn-light rounded-circle position-relative" aria-label="Wishlist">
          <i class="bi bi-heart"></i>
          <span v-if="wishlist.count" class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-dark">{{ wishlist.count }}</span>
        </router-link>
        <router-link to="/cart" class="btn btn-light rounded-circle position-relative" aria-label="Cart">
          <i class="bi bi-bag"></i>
          <span v-if="cart.itemCount" class="position-absolute top-0 start-100 translate-middle badge rounded-pill" style="background: var(--furnova-secondary)">{{ cart.itemCount }}</span>
        </router-link>
      </div>
    </nav>

    <div class="border-top d-none d-lg-block" style="border-color: #f0ece4 !important">
      <div class="container d-flex gap-4 py-2 small overflow-auto">
        <router-link class="nav-cat" to="/products">All Products</router-link>
        <router-link v-for="c in categories" :key="c.id" class="nav-cat" :to="{ name: 'products', query: { category: c.slug } }">{{ c.name }}</router-link>
      </div>
    </div>

    <div v-if="menuOpen" class="d-lg-none border-top bg-white p-3">
      <form class="mb-3" @submit.prevent="submitSearch">
        <div class="input-group">
          <input v-model="search" type="search" class="form-control" placeholder="Search products…" />
          <button class="btn btn-furnova" type="submit"><i class="bi bi-search"></i></button>
        </div>
      </form>
      <div class="d-flex flex-column gap-2">
        <router-link class="nav-cat" to="/products" @click="menuOpen = false">All Products</router-link>
        <router-link v-for="c in categories" :key="c.id" class="nav-cat" :to="{ name: 'products', query: { category: c.slug } }" @click="menuOpen = false">{{ c.name }}</router-link>
      </div>
    </div>
  </header>
</template>

<style scoped lang="scss">
.nav-cat {
  color: #444;
  text-decoration: none;
  white-space: nowrap;
  padding: 0.2rem 0;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  &:hover,
  &.router-link-exact-active {
    color: var(--furnova-primary);
    border-bottom-color: var(--furnova-secondary);
  }
}
</style>
