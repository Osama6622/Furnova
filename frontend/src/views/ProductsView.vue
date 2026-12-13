<script setup>
import { reactive, ref, watch, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import { useProductsStore } from '@/stores/productsStore';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { useCurrencyStore } from '@/stores/currencyStore';
import ProductCard from '@/components/common/ProductCard.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();
const currency = useCurrencyStore();

// Price filters: the URL/API use USD (base); the inputs show the shopper's currency.
const toDisplay = (usd) => (usd === undefined || usd === '' ? '' : String(Math.round(currency.convert(usd))));
const toUsd = (val) => (val === '' || val === null ? '' : String(currency.toBase(val)));

const viewMode = ref('grid');
const filtersOpen = ref(false);
const filters = reactive({
  search: '',
  category: '',
  brand: '',
  minPrice: '',
  maxPrice: '',
  minRating: '',
  inStock: false,
  sort: 'newest',
  page: 1,
});

function syncFromRoute() {
  const q = route.query;
  filters.search = q.search || '';
  filters.category = q.category || '';
  filters.brand = q.brand || '';
  filters.minPrice = toDisplay(q.minPrice);
  filters.maxPrice = toDisplay(q.maxPrice);
  filters.minRating = q.minRating || '';
  filters.inStock = q.inStock === 'true';
  filters.sort = q.sort || 'newest';
  filters.page = Number(q.page) || 1;
}

async function load() {
  try {
    await productsStore.fetchProducts({
      ...filters,
      minPrice: toUsd(filters.minPrice),
      maxPrice: toUsd(filters.maxPrice),
      inStock: filters.inStock ? 'true' : '',
      limit: 9,
    });
  } catch {
    /* error displayed via store.error */
  }
}

function applyFilters(resetPage = true) {
  if (resetPage) filters.page = 1;
  const query = {};
  Object.entries({ ...filters, minPrice: toUsd(filters.minPrice), maxPrice: toUsd(filters.maxPrice) }).forEach(([k, v]) => {
    if (v !== '' && v !== false && v !== null && !(k === 'page' && v === 1) && !(k === 'sort' && v === 'newest')) {
      query[k] = String(v);
    }
  });
  router.push({ name: 'products', query });
}

function clearFilters() {
  router.push({ name: 'products' });
}

function goToPage(p) {
  filters.page = p;
  applyFilters(false);
}

const activeTitle = computed(() => {
  if (filters.search) return t('products.resultsFor', { query: filters.search });
  const cat = categoriesStore.categories.find((c) => c.slug === filters.category);
  return cat ? localized(cat, 'name') : t('products.allProducts');
});

watch(
  () => currency.code,
  () => syncFromRoute()
);

watch(
  () => route.query,
  () => {
    syncFromRoute();
    load();
  }
);

onMounted(async () => {
  syncFromRoute();
  categoriesStore.fetchCategories().catch(() => {});
  categoriesStore.fetchBrands().catch(() => {});
  load();
});
</script>

<template>
  <div class="container py-4">
    <nav aria-label="breadcrumb" class="small mb-2">
      <router-link to="/" class="text-muted-warm text-decoration-none">{{ t('products.home') }}</router-link> / <span>{{ t('products.products') }}</span>
    </nav>
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
      <div>
        <h1 class="mb-0">{{ activeTitle }}</h1>
        <span class="text-muted-warm small">{{ t('products.count', { count: productsStore.pagination.total }) }}</span>
      </div>
      <div class="toolbar">
        <button class="btn btn-furnova-outline toolbar-filter d-lg-none" :aria-expanded="filtersOpen" @click="filtersOpen = !filtersOpen">
          <i class="bi bi-sliders"></i><span>{{ t('products.filters') }}</span>
        </button>
        <select v-model="filters.sort" class="form-select toolbar-sort" :aria-label="t('products.sort.newest')" @change="applyFilters()">
          <option value="newest">{{ t('products.sort.newest') }}</option>
          <option value="popularity">{{ t('products.sort.popularity') }}</option>
          <option value="price_asc">{{ t('products.sort.priceAsc') }}</option>
          <option value="price_desc">{{ t('products.sort.priceDesc') }}</option>
          <option value="rating">{{ t('products.sort.rating') }}</option>
        </select>
        <div class="btn-group toolbar-view d-none d-sm-inline-flex">
          <button class="btn" :class="viewMode === 'grid' ? 'btn-dark' : 'btn-outline-secondary'" aria-label="Grid view" @click="viewMode = 'grid'"><i class="bi bi-grid"></i></button>
          <button class="btn" :class="viewMode === 'list' ? 'btn-dark' : 'btn-outline-secondary'" aria-label="List view" @click="viewMode = 'list'"><i class="bi bi-list-ul"></i></button>
        </div>
      </div>
    </div>

    <div class="row g-4">
      <aside class="col-lg-3" :class="{ 'd-none d-lg-block': !filtersOpen }">
        <form class="furnova-card p-3" @submit.prevent="applyFilters()">
          <div class="mb-3">
            <label class="form-label">{{ t('products.search') }}</label>
            <input v-model="filters.search" type="search" class="form-control" :placeholder="t('products.searchPlaceholder')" />
          </div>
          <div class="mb-3">
            <label class="form-label">{{ t('products.category') }}</label>
            <select v-model="filters.category" class="form-select">
              <option value="">{{ t('products.allCategories') }}</option>
              <option v-for="c in categoriesStore.categories" :key="c.id" :value="c.slug">{{ localized(c, 'name') }} ({{ c.productCount }})</option>
            </select>
          </div>
          <div class="mb-3">
            <label class="form-label">{{ t('products.brand') }}</label>
            <select v-model="filters.brand" class="form-select">
              <option value="">{{ t('products.allBrands') }}</option>
              <option v-for="b in categoriesStore.brands" :key="b.id" :value="b.slug">{{ b.name }}</option>
            </select>
          </div>
          <div class="mb-3">
            <label class="form-label">{{ t('products.priceRange', { currency: currency.current.code }) }}</label>
            <div class="d-flex gap-2">
              <input v-model="filters.minPrice" type="number" min="0" class="form-control" :placeholder="t('products.min')" />
              <input v-model="filters.maxPrice" type="number" min="0" class="form-control" :placeholder="t('products.max')" />
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label">{{ t('products.minRating') }}</label>
            <select v-model="filters.minRating" class="form-select">
              <option value="">{{ t('products.anyRating') }}</option>
              <option value="4.5">{{ t('products.ratingUp', { n: '4.5' }) }}</option>
              <option value="4">{{ t('products.ratingUp', { n: '4' }) }}</option>
              <option value="3">{{ t('products.ratingUp', { n: '3' }) }}</option>
            </select>
          </div>
          <div class="form-check mb-3">
            <input id="instock" v-model="filters.inStock" type="checkbox" class="form-check-input" />
            <label class="form-check-label small" for="instock">{{ t('products.inStockOnly') }}</label>
          </div>
          <button class="btn btn-furnova w-100 mb-2" type="submit">{{ t('products.applyFilters') }}</button>
          <button class="btn btn-link text-muted-warm w-100" type="button" @click="clearFilters">{{ t('products.clearAll') }}</button>
        </form>
      </aside>

      <section class="col-lg-9">
        <LoadingSpinner v-if="productsStore.loading" :label="t('products.loading')" />
        <div v-else-if="productsStore.error" class="alert alert-danger">
          {{ productsStore.error }} <button class="btn btn-sm btn-outline-danger ms-2" @click="load">{{ t('home.retry') }}</button>
        </div>
        <EmptyState v-else-if="productsStore.products.length === 0" icon="bi-search" :title="t('products.emptyTitle')" :description="t('products.emptyDesc')" />
        <template v-else>
          <div v-if="viewMode === 'grid'" class="row g-4">
            <div v-for="p in productsStore.products" :key="p.id" class="col-12 col-sm-6 col-xl-4"><ProductCard :product="p" /></div>
          </div>
          <div v-else class="d-grid gap-3">
            <ProductCard v-for="p in productsStore.products" :key="p.id" :product="p" view-mode="list" />
          </div>

          <nav v-if="productsStore.pagination.totalPages > 1" class="mt-5" aria-label="Pagination">
            <ul class="pagination justify-content-center">
              <li class="page-item" :class="{ disabled: filters.page <= 1 }">
                <button class="page-link" @click="goToPage(filters.page - 1)">{{ t('products.previous') }}</button>
              </li>
              <li v-for="n in productsStore.pagination.totalPages" :key="n" class="page-item" :class="{ active: n === filters.page }">
                <button class="page-link" @click="goToPage(n)">{{ n }}</button>
              </li>
              <li class="page-item" :class="{ disabled: filters.page >= productsStore.pagination.totalPages }">
                <button class="page-link" @click="goToPage(filters.page + 1)">{{ t('products.next') }}</button>
              </li>
            </ul>
          </nav>
        </template>
      </section>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.toolbar-filter {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  white-space: nowrap;
}
.toolbar-sort { width: auto; min-width: 0; }
.toolbar-view { flex-shrink: 0; }
.pagination { flex-wrap: wrap; gap: 0.25rem 0; }

@media (max-width: 575.98px) {
  /* Full-width toolbar row on phones: [Filters] [Sort ▾────────] */
  .toolbar { width: 100%; }
  .toolbar-sort { flex: 1 1 auto; }
}

.page-item.active .page-link {
  background: var(--furnova-primary);
  border-color: var(--furnova-primary);
}
.page-link { color: var(--furnova-primary); }
</style>
