<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';

const auth = useAuthStore();
const router = useRouter();
const open = ref(false);

const links = [
  { to: '/admin', label: 'Dashboard', icon: 'bi-speedometer2', exact: true },
  { to: '/admin/products', label: 'Products', icon: 'bi-box' },
  { to: '/admin/categories', label: 'Categories', icon: 'bi-tags' },
  { to: '/admin/orders', label: 'Orders', icon: 'bi-receipt' },
  { to: '/admin/customers', label: 'Customers', icon: 'bi-people' },
  { to: '/admin/coupons', label: 'Coupons', icon: 'bi-percent' },
];

async function logout() {
  await auth.logout();
  router.push('/login');
}
</script>

<template>
  <div class="d-flex min-vh-100">
    <aside class="admin-side bg-dark text-white p-3 d-flex flex-column" :class="{ open }">
      <div class="font-serif fs-3 fw-bold mb-4 px-2">Furnova <small class="fs-6 opacity-50 font-sans">Admin</small></div>
      <nav class="d-grid gap-1">
        <router-link v-for="l in links" :key="l.to" :to="l.to" class="side-link rounded-3 px-3 py-2 text-decoration-none" :exact-active-class="l.exact ? 'active' : ''" :active-class="l.exact ? '' : 'active'" @click="open = false">
          <i class="bi me-2" :class="l.icon"></i>{{ l.label }}
        </router-link>
      </nav>
      <div class="mt-auto pt-4 small">
        <router-link to="/" class="side-link d-block px-3 py-2 text-decoration-none rounded-3"><i class="bi bi-shop me-2"></i>View storefront</router-link>
        <button class="btn btn-link side-link text-start w-100 px-3 py-2 text-decoration-none" @click="logout"><i class="bi bi-box-arrow-left me-2"></i>Sign out</button>
      </div>
    </aside>
    <div class="flex-grow-1" style="min-width: 0">
      <header class="bg-white border-bottom px-3 py-3 d-flex align-items-center gap-3">
        <button class="btn d-lg-none fs-4 p-0" aria-label="Toggle menu" @click="open = !open"><i class="bi bi-list"></i></button>
        <div class="ms-auto small text-muted-warm"><i class="bi bi-person-circle me-1"></i>{{ auth.fullName }} (Admin)</div>
      </header>
      <main class="p-3 p-md-4"><router-view /></main>
    </div>
  </div>
</template>

<style scoped lang="scss">
.admin-side {
  width: 250px;
  flex-shrink: 0;
  position: sticky;
  top: 0;
  height: 100vh;
}
.side-link {
  color: rgba(255, 255, 255, 0.72);
  &:hover { background: rgba(255, 255, 255, 0.08); color: #fff; }
  &.active { background: var(--furnova-secondary); color: #fff; }
}
@media (max-width: 991px) {
  .admin-side {
    position: fixed;
    z-index: 1040;
    transform: translateX(-100%);
    transition: transform 0.25s;
    &.open { transform: none; }
  }
}
</style>
