<script setup>
import { reactive, ref, watch, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useProductsStore } from '@/stores/productsStore';
import { useCategoriesStore } from '@/stores/categoriesStore';
import ProductCard from '@/components/common/ProductCard.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const route = useRoute();
const router = useRouter();
const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();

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
  filters.minPrice = q.minPrice || '';
  filters.maxPrice = q.maxPrice || '';
  filters.minRating = q.minRating || '';
  filters.inStock = q.inStock === 'true';
  filters.sort = q.sort || 'newest';
  filters.page = Number(q.page) || 1;
}

async function load() {
  try {
    await productsStore.fetchProducts({ ...filters, inStock: filters.inStock ? 'true' : '', limit: 9 });
  } catch {
    /* error displayed via store.error */
  }
}

function applyFilters(resetPage = true) {
  if (resetPage) filters.page = 1;
  const query = {};
  Object.entries(filters).forEach(([k, v]) => {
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
  if (filters.search) return `Results for “${filters.search}”`;
  const cat = categoriesStore.categories.find((c) => c.slug === filters.category);
  return cat ? cat.name : 'All Products';
});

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
      <router-link to="/" class="text-muted-warm text-decoration-none">Home</router-link> / <span>Products</span>
    </nav>
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
      <div>
        <h1 class="mb-0">{{ activeTitle }}</h1>
        <span class="text-muted-warm small">{{ productsStore.pagination.total }} products</span>
      </div>
      <div class="d-flex gap-2 align-items-center">
        <button class="btn btn-furnova-outline d-lg-none" @click="filtersOpen = !filtersOpen"><i class="bi bi-sliders me-1"></i>Filters</button>
        <select v-model="filters.sort" class="form-select" style="width: auto" aria-label="Sort" @change="applyFilters()">
          <option value="newest">Newest</option>
          <option value="popularity">Most popular</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="rating">Top rated</option>
        </select>
        <div class="btn-group">
          <button class="btn" :class="viewMode === 'grid' ? 'btn-dark' : 'btn-outline-secondary'" aria-label="Grid view" @click="viewMode = 'grid'"><i class="bi bi-grid"></i></button>
          <button class="btn" :class="viewMode === 'list' ? 'btn-dark' : 'btn-outline-secondary'" aria-label="List view" @click="viewMode = 'list'"><i class="bi bi-list-ul"></i></button>
        </div>
      </div>
    </div>

    <div class="row g-4">
      <aside class="col-lg-3" :class="{ 'd-none d-lg-block': !filtersOpen }">
        <form class="furnova-card p-3" @submit.prevent="applyFilters()">
          <div class="mb-3">
            <label class="form-label">Search</label>
            <input v-model="filters.search" type="search" class="form-control" placeholder="Search products" />
          </div>
          <div class="mb-3">
            <label class="form-label">Category</label>
            <select v-model="filters.category" class="form-select">
              <option value="">All categories</option>
              <option v-for="c in categoriesStore.categories" :key="c.id" :value="c.slug">{{ c.name }} ({{ c.productCount }})</option>
            </select>
          </div>
          <div class="mb-3">
            <label class="form-label">Brand</label>
            <select v-model="filters.brand" class="form-select">
              <option value="">All brands</option>
              <option v-for="b in categoriesStore.brands" :key="b.id" :value="b.slug">{{ b.name }}</option>
            </select>
          </div>
          <div class="mb-3">
            <label class="form-label">Price range ($)</label>
            <div class="d-flex gap-2">
              <input v-model="filters.minPrice" type="number" min="0" class="form-control" placeholder="Min" />
              <input v-model="filters.maxPrice" type="number" min="0" class="form-control" placeholder="Max" />
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label">Minimum rating</label>
            <select v-model="filters.minRating" class="form-select">
              <option value="">Any rating</option>
              <option value="4.5">4.5 &amp; up</option>
              <option value="4">4 &amp; up</option>
              <option value="3">3 &amp; up</option>
            </select>
          </div>
          <div class="form-check mb-3">
            <input id="instock" v-model="filters.inStock" type="checkbox" class="form-check-input" />
            <label class="form-check-label small" for="instock">In stock only</label>
          </div>
          <button class="btn btn-furnova w-100 mb-2" type="submit">Apply filters</button>
          <button class="btn btn-link text-muted-warm w-100" type="button" @click="clearFilters">Clear all</button>
        </form>
      </aside>

      <section class="col-lg-9">
        <LoadingSpinner v-if="productsStore.loading" label="Loading products…" />
        <div v-else-if="productsStore.error" class="alert alert-danger">
          {{ productsStore.error }} <button class="btn btn-sm btn-outline-danger ms-2" @click="load">Retry</button>
        </div>
        <EmptyState v-else-if="productsStore.products.length === 0" icon="bi-search" title="No products found" description="Try adjusting or clearing your filters." />
        <template v-else>
          <div v-if="viewMode === 'grid'" class="row g-4">
            <div v-for="p in productsStore.products" :key="p.id" class="col-6 col-xl-4"><ProductCard :product="p" /></div>
          </div>
          <div v-else class="d-grid gap-3">
            <ProductCard v-for="p in productsStore.products" :key="p.id" :product="p" view-mode="list" />
          </div>

          <nav v-if="productsStore.pagination.totalPages > 1" class="mt-5" aria-label="Pagination">
            <ul class="pagination justify-content-center">
              <li class="page-item" :class="{ disabled: filters.page <= 1 }">
                <button class="page-link" @click="goToPage(filters.page - 1)">Previous</button>
              </li>
              <li v-for="n in productsStore.pagination.totalPages" :key="n" class="page-item" :class="{ active: n === filters.page }">
                <button class="page-link" @click="goToPage(n)">{{ n }}</button>
              </li>
              <li class="page-item" :class="{ disabled: filters.page >= productsStore.pagination.totalPages }">
                <button class="page-link" @click="goToPage(filters.page + 1)">Next</button>
              </li>
            </ul>
          </nav>
        </template>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page-item.active .page-link {
  background: var(--furnova-primary);
  border-color: var(--furnova-primary);
}
.page-link { color: var(--furnova-primary); }
</style>
