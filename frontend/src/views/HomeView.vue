<script setup>
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import api from '@/services/api';
import ProductCard from '@/components/common/ProductCard.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { useToastStore } from '@/stores/toastStore';
import { resolveImageUrl, onImageError, formatPrice } from '@/utils/formatters';

const { t, tm } = useI18n();
const categoriesStore = useCategoriesStore();
const toast = useToastStore();

const bestSellers = ref([]);
const newArrivals = ref([]);
const loading = ref(true);
const error = ref('');
const email = ref('');
const subscribing = ref(false);

const testimonials = computed(() => tm('home.testimonials'));

const reasons = computed(() => [
  { icon: 'bi-tree', title: t('home.reasons.materialsTitle'), text: t('home.reasons.materialsText') },
  { icon: 'bi-truck', title: t('home.reasons.deliveryTitle'), text: t('home.reasons.deliveryText') },
  { icon: 'bi-shield-check', title: t('home.reasons.warrantyTitle'), text: t('home.reasons.warrantyText') },
  { icon: 'bi-arrow-repeat', title: t('home.reasons.returnsTitle'), text: t('home.reasons.returnsText') },
]);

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
    error.value = err.friendlyMessage;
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
    <section class="hero position-relative text-white d-flex align-items-center">
      <div class="container position-relative py-5">
        <div class="col-lg-6">
          <span class="eyebrow" style="color: #e3cfb2">{{ t('home.eyebrow') }}</span>
          <h1 class="display-3 fw-semibold mt-2 mb-3">{{ t('home.heroTitle') }}</h1>
          <p class="lead opacity-75 mb-4">{{ t('home.heroSubtitle') }}</p>
          <div class="d-flex gap-2 flex-wrap">
            <router-link to="/products" class="btn btn-furnova-accent btn-lg px-4">{{ t('home.shopCollection') }}</router-link>
            <router-link :to="{ name: 'products', query: { sort: 'newest' } }" class="btn btn-outline-light btn-lg px-4">{{ t('home.newArrivals') }}</router-link>
          </div>
        </div>
      </div>
    </section>

    <div v-if="error" class="container mt-4">
      <div class="alert alert-danger d-flex justify-content-between align-items-center">
        {{ error }} <button class="btn btn-sm btn-outline-danger" @click="load">{{ t('home.retry') }}</button>
      </div>
    </div>

    <section class="container section-pad">
      <div class="text-center mb-5">
        <span class="eyebrow">{{ t('home.browse') }}</span>
        <h2 class="display-6 mt-1">{{ t('home.shopByCategory') }}</h2>
      </div>
      <div class="row g-3">
        <div v-for="c in categoriesStore.categories" :key="c.id" class="col-6 col-md-3">
          <router-link :to="{ name: 'products', query: { category: c.slug } }" class="cat-tile d-block position-relative overflow-hidden rounded-4 text-decoration-none">
            <img :src="resolveImageUrl(c.imageUrl)" :alt="localized(c, 'name')" class="img-cover" @error="onImageError" />
            <div class="cat-overlay d-flex flex-column justify-content-end p-3 text-white">
              <h5 class="font-serif mb-0">{{ localized(c, 'name') }}</h5>
              <small class="opacity-75">{{ t('home.itemsCount', { count: c.productCount }) }}</small>
            </div>
          </router-link>
        </div>
      </div>
    </section>

    <LoadingSpinner v-if="loading" :label="t('home.loadingCollections')" />

    <template v-else>
      <section class="container pb-5">
        <div class="d-flex justify-content-between align-items-end mb-4">
          <div><span class="eyebrow">{{ t('home.lovedByCustomers') }}</span><h2 class="display-6 mt-1 mb-0">{{ t('home.bestSellers') }}</h2></div>
          <router-link :to="{ name: 'products', query: { sort: 'popularity' } }" class="text-dark">{{ t('home.viewAll') }} <i class="bi bi-arrow-right"></i></router-link>
        </div>
        <div class="row g-4">
          <div v-for="p in bestSellers" :key="p.id" class="col-12 col-sm-6 col-lg-3"><ProductCard :product="p" /></div>
        </div>
      </section>

      <section class="container pb-5">
        <div class="promo rounded-4 text-white p-4 p-md-5 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div>
            <span class="eyebrow" style="color: #e3cfb2">{{ t('home.limitedTime') }}</span>
            <h2 class="display-6 mt-1 mb-1">{{ t('home.promoTitle') }}</h2>
            <p class="mb-0 opacity-75">{{ t('home.promoText', { code: 'FURNOVA20', amount: formatPrice(750) }) }}</p>
          </div>
          <router-link :to="{ name: 'products', query: { category: 'sofas-couches' } }" class="btn btn-light btn-lg px-4 text-nowrap align-self-start align-self-md-center">{{ t('home.shopSofas') }}</router-link>
        </div>
      </section>

      <section class="container pb-5">
        <div class="d-flex justify-content-between align-items-end mb-4">
          <div><span class="eyebrow">{{ t('home.justLanded') }}</span><h2 class="display-6 mt-1 mb-0">{{ t('home.newArrivals') }}</h2></div>
          <router-link :to="{ name: 'products', query: { sort: 'newest' } }" class="text-dark">{{ t('home.viewAll') }} <i class="bi bi-arrow-right"></i></router-link>
        </div>
        <div class="row g-4">
          <div v-for="p in newArrivals" :key="p.id" class="col-12 col-sm-6 col-lg-3"><ProductCard :product="p" /></div>
        </div>
      </section>
    </template>

    <section class="bg-sand section-pad">
      <div class="container">
        <div class="text-center mb-5"><span class="eyebrow">{{ t('home.curated') }}</span><h2 class="display-6 mt-1">{{ t('home.featuredCollections') }}</h2></div>
        <div class="row g-4">
          <div v-for="c in categoriesStore.categories.slice(0, 3)" :key="c.id" class="col-md-4">
            <router-link :to="{ name: 'products', query: { category: c.slug } }" class="furnova-card d-block overflow-hidden text-decoration-none text-dark h-100">
              <div style="aspect-ratio: 16/10" class="overflow-hidden"><img :src="resolveImageUrl(c.imageUrl)" :alt="localized(c, 'name')" class="img-cover" @error="onImageError" /></div>
              <div class="p-4"><h4 class="font-serif">{{ localized(c, 'name') }}</h4><p class="text-muted-warm small mb-0">{{ localized(c, 'description') }}</p></div>
            </router-link>
          </div>
        </div>
      </div>
    </section>

    <section class="container section-pad">
      <div class="text-center mb-5"><span class="eyebrow">{{ t('home.whyFurnova') }}</span><h2 class="display-6 mt-1">{{ t('home.whyTitle') }}</h2></div>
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

    <section class="bg-white section-pad">
      <div class="container">
        <div class="text-center mb-5"><span class="eyebrow">{{ t('home.testimonialsEyebrow') }}</span><h2 class="display-6 mt-1">{{ t('home.testimonialsTitle') }}</h2></div>
        <div class="row g-4">
          <div v-for="item in testimonials" :key="item.name" class="col-md-4">
            <div class="furnova-card p-4 h-100">
              <div style="color: #c59b5f" class="mb-2"><i v-for="n in 5" :key="n" class="bi bi-star-fill"></i></div>
              <p class="mb-3">“{{ item.text }}”</p>
              <div class="small fw-semibold">{{ item.name }} <span class="text-muted-warm fw-normal">· {{ item.city }}</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="container section-pad">
      <div class="rounded-4 bg-dark text-white text-center p-4 p-md-5">
        <h2 class="display-6">{{ t('home.newsletterTitle') }}</h2>
        <p class="opacity-75">{{ t('home.newsletterText') }}</p>
        <form class="d-flex gap-2 mx-auto flex-column flex-sm-row" style="max-width: 520px" @submit.prevent="subscribe">
          <input v-model="email" type="email" required class="form-control form-control-lg" :placeholder="t('home.emailPlaceholder')" :aria-label="t('home.emailPlaceholder')" />
          <button class="btn btn-furnova-accent btn-lg px-4" :disabled="subscribing">{{ subscribing ? '…' : t('home.subscribe') }}</button>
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
