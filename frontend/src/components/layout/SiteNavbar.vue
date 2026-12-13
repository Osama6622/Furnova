<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toggleLocale, setLocale, localized } from '@/i18n';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { useToastStore } from '@/stores/toastStore';
import { useCurrencyStore } from '@/stores/currencyStore';

const { t, locale } = useI18n();
const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const cart = useCartStore();
const wishlist = useWishlistStore();
const categoriesStore = useCategoriesStore();
const toast = useToastStore();
const currency = useCurrencyStore();

const search = ref('');
const menuOpen = ref(false);

onMounted(() => {
  categoriesStore.fetchCategories().catch(() => {});
});

const categories = computed(() => categoriesStore.categories);

// Vue Router's active classes ignore the query string, so every /products?category=... link
// would look active. Decide it from the current category instead.
const isProductsPage = computed(() => route.name === 'products');
const activeCategory = computed(() => (isProductsPage.value ? route.query.category || '' : null));
const isAllActive = computed(() => isProductsPage.value && !route.query.category);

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
  toast.info(t('nav.signedOut'));
  router.push({ name: 'home' });
}
</script>

<template>
  <header class="bg-white border-bottom sticky-top" style="border-color: var(--furnova-border) !important">
    <nav class="container py-3 d-flex align-items-center gap-2 gap-sm-3">
      <button class="nav-burger d-lg-none" :aria-label="t('nav.menu')" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
        <i class="bi" :class="menuOpen ? 'bi-x-lg' : 'bi-list'"></i>
      </button>

      <router-link to="/" class="brand text-decoration-none d-flex align-items-center gap-2" @click="menuOpen = false">
        <span class="brand-mark font-serif">F</span>
        <span class="brand-name font-serif fw-bold text-dark">{{ t('brand.name') }}</span>
      </router-link>

      <form class="flex-grow-1 mx-lg-4 d-none d-lg-block" style="max-width: 500px" role="search" @submit.prevent="submitSearch">
        <div class="input-group">
          <input v-model="search" type="search" class="form-control border-end-0" :placeholder="t('nav.searchPlaceholder')" :aria-label="t('nav.searchPlaceholder')" />
          <button class="btn btn-furnova" type="submit" aria-label="Search"><i class="bi bi-search"></i></button>
        </div>
      </form>

      <div class="ms-auto d-flex align-items-center gap-1 gap-sm-2">
        <!-- Currency (in the ☰ menu on phones) -->
        <div class="dropdown d-none d-md-block">
          <button
            class="nav-pill dropdown-toggle"
            type="button"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            :aria-label="t('nav.currency')"
          >
            <i class="bi bi-currency-exchange"></i>
            <span>{{ currency.current.code }}</span>
          </button>
          <ul class="dropdown-menu dropdown-menu-end nav-menu">
            <li class="nav-menu-header">{{ t('nav.currency') }}</li>
            <li v-for="c in currency.currencies" :key="c.code">
              <button
                class="dropdown-item"
                :class="{ selected: c.code === currency.code }"
                @click="currency.setCurrency(c.code)"
              >
                <span class="nav-menu-code">{{ c.code }}</span>
                <span class="flex-grow-1">{{ localized(c, 'name') }}</span>
                <i class="bi bi-check2 nav-menu-check"></i>
              </button>
            </li>
          </ul>
        </div>

        <!-- Language (in the ☰ menu on phones) -->
        <button
          type="button"
          class="nav-pill d-none d-md-inline-flex"
          :aria-label="locale === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'"
          @click="toggleLocale"
        >
          <i class="bi bi-translate"></i>
          <span>{{ locale === 'ar' ? 'EN' : 'العربية' }}</span>
        </button>

        <!-- Account -->
        <div v-if="auth.isAuthenticated" class="dropdown">
          <button class="nav-pill nav-pill-account dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" :aria-label="t('nav.myAccount')">
            <i class="bi bi-person-circle fs-6"></i>
            <span class="d-none d-md-inline">{{ auth.user.firstName }}</span>
          </button>
          <ul class="dropdown-menu dropdown-menu-end nav-menu">
            <li class="nav-menu-header">{{ auth.fullName }}<small>{{ auth.user.email }}</small></li>
            <li><router-link class="dropdown-item" to="/account"><i class="bi bi-person"></i>{{ t('nav.myAccount') }}</router-link></li>
            <li><router-link class="dropdown-item" to="/account/orders"><i class="bi bi-box-seam"></i>{{ t('nav.myOrders') }}</router-link></li>
            <li><router-link class="dropdown-item" to="/account/wishlist"><i class="bi bi-heart"></i>{{ t('nav.wishlist') }}</router-link></li>
            <li v-if="auth.isAdmin"><router-link class="dropdown-item" to="/admin"><i class="bi bi-speedometer2"></i>{{ t('nav.adminDashboard') }}</router-link></li>
            <li><hr class="dropdown-divider" /></li>
            <li><button class="dropdown-item danger" @click="logout"><i class="bi bi-box-arrow-right"></i>{{ t('nav.signOut') }}</button></li>
          </ul>
        </div>
        <router-link v-else to="/login" class="nav-pill nav-pill-account" :aria-label="t('nav.signIn')">
          <i class="bi bi-person"></i><span class="d-none d-md-inline">{{ t('nav.signIn') }}</span>
        </router-link>

        <!-- Wishlist & cart -->
        <router-link to="/account/wishlist" class="nav-icon" :aria-label="t('nav.wishlist')">
          <i class="bi bi-heart"></i>
          <span v-if="wishlist.count" class="nav-badge">{{ wishlist.count > 99 ? '99+' : wishlist.count }}</span>
        </router-link>
        <router-link to="/cart" class="nav-icon" :aria-label="t('nav.cart')">
          <i class="bi bi-bag"></i>
          <span v-if="cart.itemCount" class="nav-badge accent">{{ cart.itemCount > 99 ? '99+' : cart.itemCount }}</span>
        </router-link>
      </div>
    </nav>

    <div class="border-top d-none d-lg-block" style="border-color: #f0ece4 !important">
      <div class="container d-flex gap-4 py-2 small overflow-auto">
        <router-link class="nav-cat" :class="{ active: isAllActive }" active-class="" exact-active-class="" to="/products">{{ t('nav.allProducts') }}</router-link>
        <router-link
          v-for="c in categories"
          :key="c.id"
          class="nav-cat"
          :class="{ active: activeCategory === c.slug }"
          active-class=""
          exact-active-class=""
          :aria-current="activeCategory === c.slug ? 'page' : undefined"
          :to="{ name: 'products', query: { category: c.slug } }"
        >
          {{ localized(c, 'name') }}
        </router-link>
      </div>
    </div>

    <div v-if="menuOpen" class="d-lg-none border-top bg-white p-3 mobile-menu">
      <form class="mb-3" @submit.prevent="submitSearch">
        <div class="input-group">
          <input v-model="search" type="search" class="form-control" :placeholder="t('nav.searchPlaceholder')" :aria-label="t('nav.searchPlaceholder')" />
          <button class="btn btn-furnova" type="submit" aria-label="Search"><i class="bi bi-search"></i></button>
        </div>
      </form>

      <!-- Language & currency live here on phones -->
      <div class="d-md-none mb-3 d-grid gap-2">
        <div class="pref-row">
          <span class="pref-label"><i class="bi bi-translate"></i>{{ t('nav.language') }}</span>
          <div class="seg" role="group" :aria-label="t('nav.language')">
            <button type="button" :class="{ on: locale === 'en' }" @click="setLocale('en')">English</button>
            <button type="button" :class="{ on: locale === 'ar' }" @click="setLocale('ar')">العربية</button>
          </div>
        </div>
        <div class="pref-row">
          <span class="pref-label"><i class="bi bi-currency-exchange"></i>{{ t('nav.currency') }}</span>
          <div class="seg" role="group" :aria-label="t('nav.currency')">
            <button
              v-for="c in currency.currencies"
              :key="c.code"
              type="button"
              :class="{ on: c.code === currency.code }"
              @click="currency.setCurrency(c.code)"
            >
              {{ c.code }}
            </button>
          </div>
        </div>
      </div>

      <div class="d-flex flex-column gap-2">
        <router-link class="nav-cat" :class="{ active: isAllActive }" active-class="" exact-active-class="" to="/products" @click="menuOpen = false">{{ t('nav.allProducts') }}</router-link>
        <router-link
          v-for="c in categories"
          :key="c.id"
          class="nav-cat"
          :class="{ active: activeCategory === c.slug }"
          active-class=""
          exact-active-class=""
          :to="{ name: 'products', query: { category: c.slug } }"
          @click="menuOpen = false"
        >
          {{ localized(c, 'name') }}
        </router-link>
      </div>
    </div>
  </header>
</template>

<style scoped lang="scss">
/* Brand */
.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 0.5rem;
  background: var(--furnova-primary);
  color: #fff;
  font-size: 1.3rem;
  font-weight: 700;
}
.brand-name {
  font-size: 1.75rem;
  letter-spacing: 0.04em;
  white-space: nowrap;
}
.nav-burger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-inline-start: -6px;
  border: 0;
  border-radius: 0.5rem;
  background: transparent;
  color: var(--furnova-primary);
  font-size: 1.6rem;
  &:hover { background: var(--furnova-sand); }
}

/* Mobile menu preferences */
.pref-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.pref-label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.85rem;
  color: var(--furnova-muted);
  i { color: var(--furnova-secondary-dark); }
}
.seg {
  display: inline-flex;
  padding: 3px;
  border: 1px solid var(--furnova-border);
  border-radius: 999px;
  background: #fff;
  button {
    border: 0;
    background: transparent;
    padding: 0.35rem 0.8rem;
    border-radius: 999px;
    font-size: 0.82rem;
    font-weight: 500;
    color: var(--furnova-primary);
    transition: background-color 0.15s, color 0.15s;
    &:hover { background: var(--furnova-sand); }
    &.on { background: var(--furnova-primary); color: #fff; }
  }
}

@media (max-width: 767.98px) {
  /* Account becomes a 40px circle matching wishlist/cart */
  .nav-pill-account {
    width: 40px;
    padding: 0;
    justify-content: center;
    &.dropdown-toggle::after { display: none; }
  }
}
@media (max-width: 400px) {
  .brand-name { font-size: 1.4rem; }
  .brand-mark { width: 30px; height: 30px; font-size: 1.1rem; }
}

/* Pill buttons: currency, language, account */
.nav-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  height: 40px;
  padding: 0 0.95rem;
  border: 1px solid var(--furnova-border);
  border-radius: 999px;
  background: #fff;
  color: var(--furnova-primary);
  font-size: 0.85rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s, box-shadow 0.2s;

  i { color: var(--furnova-secondary-dark); transition: color 0.2s; }

  &:hover {
    background: var(--furnova-sand);
    border-color: var(--furnova-secondary);
  }
  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px rgba(184, 155, 122, 0.3);
  }
  /* Open dropdown */
  &.show {
    background: var(--furnova-primary);
    border-color: var(--furnova-primary);
    color: #fff;
    i { color: #e3cfb2; }
  }
  &.dropdown-toggle::after {
    margin-inline-start: 0.1rem;
    transition: transform 0.2s;
  }
  &.dropdown-toggle.show::after { transform: rotate(180deg); }
}

/* Circular icon buttons: wishlist, cart */
.nav-icon {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--furnova-border);
  background: #fff;
  color: var(--furnova-primary);
  font-size: 1.05rem;
  text-decoration: none;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s, transform 0.2s;

  &:hover {
    background: var(--furnova-sand);
    border-color: var(--furnova-secondary);
    color: var(--furnova-secondary-dark);
    transform: translateY(-1px);
  }
  &.router-link-active {
    background: var(--furnova-primary);
    border-color: var(--furnova-primary);
    color: #fff;
  }
  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px rgba(184, 155, 122, 0.3);
  }
}

/* Count badge pinned to the icon's top corner (flips automatically in RTL) */
.nav-badge {
  position: absolute;
  top: -5px;
  inset-inline-end: -5px;
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: 999px;
  border: 2px solid #fff;
  background: var(--furnova-primary);
  color: #fff;
  font-size: 0.66rem;
  font-weight: 700;
  line-height: 15px;
  text-align: center;
  pointer-events: none;

  &.accent { background: var(--furnova-secondary); }
}

/* Dropdown menus */
.nav-menu {
  min-width: 230px;
  padding: 0.4rem;
  margin-top: 0.4rem !important;
  border: 1px solid var(--furnova-border);
  border-radius: 0.85rem;
  box-shadow: 0 16px 36px rgba(37, 37, 37, 0.12);
  animation: menu-in 0.16s ease-out;

  .nav-menu-header {
    display: flex;
    flex-direction: column;
    padding: 0.45rem 0.75rem 0.55rem;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--furnova-muted);

    small {
      font-size: 0.75rem;
      font-weight: 400;
      letter-spacing: 0;
      text-transform: none;
    }
  }

  .dropdown-item {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding: 0.55rem 0.75rem;
    border-radius: 0.55rem;
    font-size: 0.88rem;
    color: var(--furnova-primary);
    transition: background-color 0.15s, color 0.15s;

    > i {
      width: 1rem;
      color: var(--furnova-secondary-dark);
      transition: color 0.15s;
    }

    &:hover,
    &:focus {
      background: var(--furnova-sand);
      color: var(--furnova-primary);
      > i { color: var(--furnova-primary); }
    }
    &:active,
    &.router-link-exact-active {
      background: #e9dfd1;
      color: var(--furnova-primary);
    }

    &.selected {
      background: rgba(184, 155, 122, 0.16);
      font-weight: 600;
    }

    &.danger {
      color: #b5453a;
      > i { color: #b5453a; }
      &:hover, &:focus { background: #fbecea; color: #9c3329; }
    }
  }

  .nav-menu-code {
    min-width: 2.6rem;
    padding: 0.1rem 0.4rem;
    border-radius: 0.35rem;
    background: var(--furnova-sand);
    font-size: 0.72rem;
    font-weight: 700;
    text-align: center;
    letter-spacing: 0.04em;
  }
  .selected .nav-menu-code {
    background: var(--furnova-secondary);
    color: #fff;
  }

  .nav-menu-check { visibility: hidden; color: var(--furnova-secondary-dark); }
  .selected .nav-menu-check { visibility: visible; }

  .dropdown-divider {
    margin: 0.35rem 0.25rem;
    border-color: var(--furnova-border);
  }
}

/* Uses the standalone `translate` property so it doesn't fight Popper's inline `transform`. */
@keyframes menu-in {
  from { opacity: 0; translate: 0 -4px; }
  to { opacity: 1; translate: 0 0; }
}

@media (max-width: 575px) {
  .nav-pill { padding: 0 0.7rem; }
}

.nav-cat {
  color: #444;
  text-decoration: none;
  white-space: nowrap;
  padding: 0.2rem 0;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  &:hover {
    color: var(--furnova-primary);
    border-bottom-color: rgba(184, 155, 122, 0.45);
  }
  &.active {
    color: var(--furnova-primary);
    font-weight: 600;
    border-bottom-color: var(--furnova-secondary);
  }
}
</style>
