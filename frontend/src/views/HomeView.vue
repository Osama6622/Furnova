<script setup>
import { ref, onMounted } from 'vue';
import api from '@/services/api';
import ProductCard from '@/components/common/ProductCard.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { useToastStore } from '@/stores/toastStore';
import { resolveImageUrl, onImageError } from '@/utils/formatters';

const categoriesStore = useCategoriesStore();
const toast = useToastStore();

const bestSellers = ref([]);
const newArrivals = ref([]);
const loading = ref(true);
const error = ref('');
const email = ref('');
const subscribing = ref(false);

const testimonials = [
  { name: 'Maya L.', city: 'San Francisco', text: 'The Soren sofa arrived beautifully packed and looks even better in person. The service was impeccable.' },
  { name: 'Daniel F.', city: 'Los Angeles', text: 'Solid oak table that feels like an heirloom. Furnova made the whole process effortless.' },
  { name: 'Hannah K.', city: 'Portland', text: 'Gorgeous lighting and decor. Everything matched our calm, neutral palette perfectly.' },
];

const reasons = [
  { icon: 'bi-tree', title: 'Honest Materials', text: 'Solid oak, walnut, linen and stone — sustainably sourced.' },
  { icon: 'bi-truck', title: 'White-Glove Delivery', text: 'Careful delivery and in-room assembly available.' },
  { icon: 'bi-shield-check', title: 'Long Warranties', text: 'Up to 10-year structural warranty on select pieces.' },
  { icon: 'bi-arrow-repeat', title: '30-Day Returns', text: 'Live with it. Not in love? Send it back.' },
];

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [best, fresh] = await Promise.all([
      api.get('/products', { params: { bestSeller: true, sort: 'popularity', limit: 4 } }),
      api.get('/products', { params: { newArrival: true, sort: 'newest', limit: 4 } }),
      categoriesStore.fetchCategories(),
    ]);
    bestSellers.value = best.data.data.products;
    newArrivals.value = fresh.data.data.products;
  } catch (err) {
    error.value = err.friendlyMessage || 'Failed to load products.';
  } finally {
    loading.value = false;
  }
}

async function subscribe() {
  subscribing.value = true;
  try {
    const { data } = await api.post('/newsletter/subscribe', { email: email.value });
    toast.success(data.message);
    email.value = '';
  } catch (err) {
    toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage);
  } finally {
    subscribing.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="hero position-relative text-white d-flex align-items-center">
      <div class="container position-relative py-5">
        <div class="col-lg-6">
          <span class="eyebrow" style="color: #e3cfb2">New Season Collection</span>
          <h1 class="display-3 fw-semibold mt-2 mb-3">Calm, considered furniture for modern living.</h1>
          <p class="lead opacity-75 mb-4">Timeless pieces in oak, linen and stone — designed to make every room feel effortless.</p>
          <div class="d-flex gap-2 flex-wrap">
            <router-link to="/products" class="btn btn-furnova-accent btn-lg px-4">Shop the Collection</router-link>
            <router-link :to="{ name: 'products', query: { sort: 'newest' } }" class="btn btn-outline-light btn-lg px-4">New Arrivals</router-link>
          </div>
        </div>
      </div>
    </section>

    <div v-if="error" class="container mt-4">
      <div class="alert alert-danger d-flex justify-content-between align-items-center">
        {{ error }} <button class="btn btn-sm btn-outline-danger" @click="load">Retry</button>
      </div>
    </div>

    <!-- Categories -->
    <section class="container section-pad">
      <div class="text-center mb-5">
        <span class="eyebrow">Browse</span>
        <h2 class="display-6 mt-1">Shop by Category</h2>
      </div>
      <div class="row g-3">
        <div v-for="c in categoriesStore.categories" :key="c.id" class="col-6 col-md-3">
          <router-link :to="{ name: 'products', query: { category: c.slug } }" class="cat-tile d-block position-relative overflow-hidden rounded-4 text-decoration-none">
            <img :src="resolveImageUrl(c.imageUrl)" :alt="c.name" class="img-cover" @error="onImageError" />
            <div class="cat-overlay d-flex flex-column justify-content-end p-3 text-white">
              <h5 class="font-serif mb-0">{{ c.name }}</h5>
              <small class="opacity-75">{{ c.productCount }} items</small>
            </div>
          </router-link>
        </div>
      </div>
    </section>

    <LoadingSpinner v-if="loading" label="Loading collections…" />

    <template v-else>
      <!-- Best sellers -->
      <section class="container pb-5">
        <div class="d-flex justify-content-between align-items-end mb-4">
          <div><span class="eyebrow">Loved by customers</span><h2 class="display-6 mt-1 mb-0">Best Sellers</h2></div>
          <router-link :to="{ name: 'products', query: { sort: 'popularity' } }" class="text-dark">View all <i class="bi bi-arrow-right"></i></router-link>
        </div>
        <div class="row g-4">
          <div v-for="p in bestSellers" :key="p.id" class="col-6 col-lg-3"><ProductCard :product="p" /></div>
        </div>
      </section>

      <!-- Promo banner -->
      <section class="container pb-5">
        <div class="promo rounded-4 text-white p-5 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div>
            <span class="eyebrow" style="color: #e3cfb2">Limited time</span>
            <h2 class="display-6 mt-1 mb-1">Save 20% on the Living Room Edit</h2>
            <p class="mb-0 opacity-75">Use code <strong>FURNOVA20</strong> on orders over $750.</p>
          </div>
          <router-link :to="{ name: 'products', query: { category: 'sofas-couches' } }" class="btn btn-light btn-lg px-4">Shop Sofas</router-link>
        </div>
      </section>

      <!-- New arrivals -->
      <section class="container pb-5">
        <div class="d-flex justify-content-between align-items-end mb-4">
          <div><span class="eyebrow">Just landed</span><h2 class="display-6 mt-1 mb-0">New Arrivals</h2></div>
          <router-link :to="{ name: 'products', query: { sort: 'newest' } }" class="text-dark">View all <i class="bi bi-arrow-right"></i></router-link>
        </div>
        <div class="row g-4">
          <div v-for="p in newArrivals" :key="p.id" class="col-6 col-lg-3"><ProductCard :product="p" /></div>
        </div>
      </section>
    </template>

    <!-- Featured collections -->
    <section class="bg-sand section-pad">
      <div class="container">
        <div class="text-center mb-5"><span class="eyebrow">Curated</span><h2 class="display-6 mt-1">Featured Collections</h2></div>
        <div class="row g-4">
          <div v-for="c in categoriesStore.categories.slice(0, 3)" :key="c.id" class="col-md-4">
            <router-link :to="{ name: 'products', query: { category: c.slug } }" class="furnova-card d-block overflow-hidden text-decoration-none text-dark h-100">
              <div style="aspect-ratio: 16/10" class="overflow-hidden"><img :src="resolveImageUrl(c.imageUrl)" :alt="c.name" class="img-cover" @error="onImageError" /></div>
              <div class="p-4"><h4 class="font-serif">{{ c.name }}</h4><p class="text-muted-warm small mb-0">{{ c.description }}</p></div>
            </router-link>
          </div>
        </div>
      </div>
    </section>

    <!-- Why Furnova -->
    <section class="container section-pad">
      <div class="text-center mb-5"><span class="eyebrow">Why Furnova</span><h2 class="display-6 mt-1">Built to last, made to feel good</h2></div>
      <div class="row g-4">
        <div v-for="r in reasons" :key="r.title" class="col-6 col-lg-3 text-center">
          <div class="mx-auto mb-3 rounded-circle bg-sand d-flex align-items-center justify-content-center" style="width: 64px; height: 64px">
            <i class="bi fs-3" :class="r.icon" style="color: var(--furnova-secondary-dark)"></i>
          </div>
          <h5 class="font-serif">{{ r.title }}</h5>
          <p class="text-muted-warm small">{{ r.text }}</p>
        </div>
      </div>
    </section>

    <!-- Testimonials -->
    <section class="bg-white section-pad">
      <div class="container">
        <div class="text-center mb-5"><span class="eyebrow">Testimonials</span><h2 class="display-6 mt-1">What our customers say</h2></div>
        <div class="row g-4">
          <div v-for="t in testimonials" :key="t.name" class="col-md-4">
            <div class="furnova-card p-4 h-100">
              <div style="color: #c59b5f" class="mb-2"><i v-for="n in 5" :key="n" class="bi bi-star-fill"></i></div>
              <p class="mb-3">“{{ t.text }}”</p>
              <div class="small fw-semibold">{{ t.name }} <span class="text-muted-warm fw-normal">· {{ t.city }}</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Newsletter -->
    <section class="container section-pad">
      <div class="rounded-4 bg-dark text-white text-center p-5">
        <h2 class="display-6">Join the Furnova Journal</h2>
        <p class="opacity-75">Design inspiration and early access to new collections.</p>
        <form class="d-flex gap-2 mx-auto flex-column flex-sm-row" style="max-width: 520px" @submit.prevent="subscribe">
          <input v-model="email" type="email" required class="form-control form-control-lg" placeholder="Your email address" aria-label="Email address" />
          <button class="btn btn-furnova-accent btn-lg px-4" :disabled="subscribing">{{ subscribing ? '…' : 'Subscribe' }}</button>
        </form>
      </div>
    </section>
  </div>
</template>

<style scoped lang="scss">
.hero {
  min-height: 600px;
  background: linear-gradient(90deg, rgba(20, 18, 16, 0.78) 0%, rgba(20, 18, 16, 0.25) 70%),
    url('https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1800&q=80') center / cover;
}
.cat-tile {
  aspect-ratio: 1 / 1;
  img { transition: transform 0.6s ease; }
  &:hover img { transform: scale(1.06); }
}
.cat-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 40%, rgba(0, 0, 0, 0.65));
}
.promo {
  background: linear-gradient(110deg, #2b2623, #5b4a38);
}
</style>
