<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toggleLocale } from '@/i18n';
import { useAuthStore } from '@/stores/authStore';

const { t, locale } = useI18n();
const auth = useAuthStore();
const router = useRouter();
const open = ref(false);

const links = computed(() => [
  { to: '/admin', label: t('admin.dashboard'), icon: 'bi-speedometer2', exact: true },
  { to: '/admin/products', label: t('admin.products'), icon: 'bi-box' },
  { to: '/admin/categories', label: t('admin.categories'), icon: 'bi-tags' },
  { to: '/admin/orders', label: t('admin.orders'), icon: 'bi-receipt' },
  { to: '/admin/customers', label: t('admin.customers'), icon: 'bi-people' },
  { to: '/admin/coupons', label: t('admin.coupons'), icon: 'bi-percent' },
  { to: '/admin/currencies', label: t('admin.currencies'), icon: 'bi-currency-exchange' },
]);

async function logout() {
  await auth.logout();
  router.push('/login');
}
</script>

<template>
  <div class="d-flex min-vh-100">
    <aside class="admin-side bg-dark text-white p-3 d-flex flex-column" :class="{ open }">
      <div class="font-serif fs-3 fw-bold mb-4 px-2">{{ t('brand.name') }} <small class="fs-6 opacity-50 font-sans">{{ t('admin.adminLabel') }}</small></div>
      <nav class="d-grid gap-1">
        <router-link v-for="l in links" :key="l.to" :to="l.to" class="side-link rounded-3 px-3 py-2 text-decoration-none" :exact-active-class="l.exact ? 'active' : ''" :active-class="l.exact ? '' : 'active'" @click="open = false">
          <i class="bi me-2" :class="l.icon"></i>{{ l.label }}
        </router-link>
      </nav>
      <div class="mt-auto pt-4 small">
        <router-link to="/" class="side-link d-block px-3 py-2 text-decoration-none rounded-3"><i class="bi bi-shop me-2"></i>{{ t('admin.viewStorefront') }}</router-link>
        <button class="btn btn-link side-link text-start w-100 px-3 py-2 text-decoration-none" @click="logout"><i class="bi bi-box-arrow-left me-2"></i>{{ t('nav.signOut') }}</button>
      </div>
    </aside>
    <div v-if="open" class="admin-backdrop d-lg-none" @click="open = false"></div>
    <div class="flex-grow-1" style="min-width: 0">
      <header class="bg-white border-bottom px-3 py-3 d-flex align-items-center gap-3">
        <button class="btn d-lg-none fs-4 p-0" aria-label="Toggle menu" @click="open = !open"><i class="bi bi-list"></i></button>
        <div class="ms-auto d-flex align-items-center gap-3">
          <button type="button" class="btn btn-light btn-sm rounded-pill px-3 border" @click="toggleLocale">
            <i class="bi bi-translate me-1"></i>{{ locale === 'ar' ? 'EN' : 'العربية' }}
          </button>
          <span class="small text-muted-warm"><i class="bi bi-person-circle me-1"></i>{{ auth.fullName }} ({{ t('admin.adminLabel') }})</span>
        </div>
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
    top: 0;
    inset-inline-start: 0;
    z-index: 1040;
    transform: translateX(-100%);
    transition: transform 0.25s;
    &.open { transform: none; }
  }
  /* In Arabic the sidebar lives on the right, so it hides to the right. */
  [dir='rtl'] .admin-side { transform: translateX(100%); }
  [dir='rtl'] .admin-side.open { transform: none; }
}
.admin-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1035;
  background: rgba(20, 18, 16, 0.45);
}
</style>
