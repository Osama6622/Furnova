<script setup>
const links = [
  { to: '/account', label: 'Profile', icon: 'bi-person', exact: true },
  { to: '/account/addresses', label: 'Addresses', icon: 'bi-geo-alt' },
  { to: '/account/orders', label: 'My Orders', icon: 'bi-box-seam' },
  { to: '/account/wishlist', label: 'Wishlist', icon: 'bi-heart' },
  { to: '/account/password', label: 'Password', icon: 'bi-shield-lock' },
];
</script>

<template>
  <div class="container py-4">
    <h1 class="mb-4">My Account</h1>
    <div class="row g-4">
      <aside class="col-lg-3">
        <div class="furnova-card p-2 d-flex flex-lg-column flex-wrap gap-1">
          <router-link v-for="l in links" :key="l.to" :to="l.to" class="acc-link rounded-3 px-3 py-2 text-decoration-none" :exact-active-class="l.exact ? 'active' : ''" :active-class="l.exact ? '' : 'active'">
            <i class="bi me-2" :class="l.icon"></i>{{ l.label }}
          </router-link>
        </div>
      </aside>
      <section class="col-lg-9"><router-view /></section>
    </div>
  </div>
</template>

<style scoped>
.acc-link { color: #444; }
.acc-link:hover { background: var(--furnova-sand); }
.acc-link.active { background: var(--furnova-primary); color: #fff; }
</style>
