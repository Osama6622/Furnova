<script setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import StarRating from './StarRating.vue';
import { useCartStore } from '@/stores/cartStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';
import { formatPrice, resolveImageUrl, onImageError, discountPercent } from '@/utils/formatters';

const props = defineProps({
  product: { type: Object, required: true },
  viewMode: { type: String, default: 'grid' },
});

const { t } = useI18n();
const router = useRouter();
const cartStore = useCartStore();
const wishlistStore = useWishlistStore();
const authStore = useAuthStore();
const toast = useToastStore();

const adding = ref(false);

const displayName = computed(() => localized(props.product, 'name'));
const displayShort = computed(() => localized(props.product, 'shortDesc') || localized(props.product, 'description')?.slice(0, 140));
const displayCategory = computed(() => localized(props.product.category, 'name'));
const primaryImage = computed(() => resolveImageUrl(props.product.images?.[0]?.url || props.product.image));
const pctOff = computed(() => discountPercent(props.product.price, props.product.discountPrice));
const inWishlist = computed(() => wishlistStore.isInWishlist(props.product.id));

async function handleAddToCart() {
  if (props.product.stock <= 0) return;
  adding.value = true;
  try {
    await cartStore.addItem(props.product, 1);
    toast.success(t('products.addedToast', { name: displayName.value }));
  } catch (err) {
    toast.error(err.friendlyMessage);
  } finally {
    adding.value = false;
  }
}

async function handleWishlist() {
  if (!authStore.isAuthenticated) {
    toast.info(t('products.wishlistLoginToast'));
    router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } });
    return;
  }
  try {
    const added = await wishlistStore.toggleWishlist(props.product.id);
    toast.success(added ? t('products.wishlistAdded') : t('products.wishlistRemoved'));
  } catch (err) {
    toast.error(err.friendlyMessage);
  }
}
</script>

<template>
  <!-- LIST VIEW -->
  <div v-if="viewMode === 'list'" class="furnova-card p-3">
    <div class="row g-3 align-items-center">
      <div class="col-md-4 col-lg-3">
        <router-link :to="`/products/${product.slug}`" class="d-block position-relative overflow-hidden rounded-3" style="aspect-ratio: 4/3">
          <img :src="primaryImage" :alt="displayName" class="img-cover product-img" @error="onImageError" />
          <span v-if="pctOff > 0" class="badge bg-dark position-absolute top-0 start-0 m-2">-{{ pctOff }}%</span>
        </router-link>
      </div>
      <div class="col-md-8 col-lg-9">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div>
            <span class="eyebrow">{{ product.brand?.name || t('brand.name') }} · {{ displayCategory }}</span>
            <h5 class="font-serif fs-4 mt-1 mb-1">
              <router-link :to="`/products/${product.slug}`" class="text-decoration-none text-dark">{{ displayName }}</router-link>
            </h5>
          </div>
          <button
            class="btn btn-sm rounded-circle border"
            :class="inWishlist ? 'btn-dark' : 'btn-light'"
            aria-label="Toggle wishlist"
            @click="handleWishlist"
          >
            <i class="bi" :class="inWishlist ? 'bi-heart-fill text-danger' : 'bi-heart'"></i>
          </button>
        </div>
        <StarRating :rating="product.avgRating" :count="product.reviewCount" class="mb-2" />
        <p class="text-muted-warm small mb-3">{{ displayShort }}</p>
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div class="d-flex align-items-baseline gap-2">
            <span class="fs-5 fw-semibold">{{ formatPrice(product.discountPrice || product.price) }}</span>
            <span v-if="product.discountPrice" class="text-muted-warm text-decoration-line-through small">
              {{ formatPrice(product.price) }}
            </span>
            <span
              class="badge rounded-pill ms-2"
              :class="product.stock > 0 ? 'bg-success-subtle text-success-emphasis' : 'bg-danger-subtle text-danger-emphasis'"
            >
              {{ product.stock > 0 ? t('products.inStockCount', { count: product.stock }) : t('products.outOfStock') }}
            </span>
          </div>
          <div class="d-flex gap-2">
            <router-link :to="`/products/${product.slug}`" class="btn btn-furnova-outline btn-sm px-3">
              {{ t('products.viewDetails') }}
            </router-link>
            <button
              class="btn btn-furnova btn-sm px-3"
              :disabled="product.stock <= 0 || adding"
              @click="handleAddToCart"
            >
              <i class="bi bi-bag-plus me-1"></i>
              {{ adding ? t('products.adding') : t('products.addToCart') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- GRID VIEW -->
  <div v-else class="furnova-card h-100 d-flex flex-column overflow-hidden product-card">
    <div class="position-relative overflow-hidden bg-sand" style="aspect-ratio: 4/3">
      <router-link :to="`/products/${product.slug}`" class="d-block w-100 h-100">
        <img :src="primaryImage" :alt="displayName" class="img-cover product-img" @error="onImageError" />
      </router-link>

      <div class="position-absolute top-0 start-0 m-2 d-flex flex-column gap-1">
        <span v-if="pctOff > 0" class="badge bg-dark rounded-pill px-2 py-1">-{{ pctOff }}%</span>
        <span v-else-if="product.isNewArrival" class="badge bg-white text-dark border rounded-pill px-2 py-1">{{ t('products.newBadge') }}</span>
        <span v-if="product.stock <= 0" class="badge bg-danger rounded-pill px-2 py-1">{{ t('products.soldOut') }}</span>
      </div>

      <button
        class="btn btn-sm rounded-circle position-absolute top-0 end-0 m-2 wishlist-btn shadow-sm"
        :class="inWishlist ? 'btn-dark' : 'btn-light'"
        aria-label="Toggle wishlist"
        @click.prevent="handleWishlist"
      >
        <i class="bi" :class="inWishlist ? 'bi-heart-fill text-danger' : 'bi-heart'"></i>
      </button>
    </div>

    <div class="p-3 d-flex flex-column flex-grow-1">
      <div class="d-flex justify-content-between align-items-start gap-2 mb-1 card-meta">
        <span class="eyebrow card-brand">{{ product.brand?.name || t('brand.name') }}</span>
        <StarRating :rating="product.avgRating" :count="product.reviewCount" size="0.76rem" class="card-rating" />
      </div>

      <h6 class="font-serif fs-5 mb-1">
        <router-link :to="`/products/${product.slug}`" class="text-decoration-none text-dark">
          {{ displayName }}
        </router-link>
      </h6>

      <p v-if="displayShort" class="text-muted-warm small mb-3 line-clamp-2">
        {{ displayShort }}
      </p>

      <div class="card-foot mt-auto pt-2 border-top">
        <div class="card-price">
          <span class="fw-semibold">{{ formatPrice(product.discountPrice || product.price) }}</span>
          <span v-if="product.discountPrice" class="text-muted-warm text-decoration-line-through small">
            {{ formatPrice(product.price) }}
          </span>
        </div>
        <button
          class="btn btn-furnova btn-sm card-add"
          :disabled="product.stock <= 0 || adding"
          :aria-label="product.stock <= 0 ? t('products.soldOut') : t('products.addToCart')"
          :title="product.stock <= 0 ? t('products.soldOut') : t('products.addToCart')"
          @click="handleAddToCart"
        >
          <i class="bi" :class="adding ? 'bi-hourglass-split' : 'bi-bag-plus'"></i>
          <span class="card-add-label">{{ product.stock <= 0 ? t('products.soldOut') : t('products.add') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.product-card {
  .product-img {
    transition: transform 0.55s ease;
  }
  &:hover .product-img {
    transform: scale(1.05);
  }
}
.wishlist-btn {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* The card body adapts to the card's own width (works in 2-, 3- and 4-column grids). */
.product-card {
  container-type: inline-size;
}
.card-brand {
  font-size: 0.66rem;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card-rating { flex-shrink: 0; }
.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  border-color: #f0ece4 !important;
}
.card-price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 0.35rem;
  min-width: 0;
  line-height: 1.25;
}
.card-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  flex-shrink: 0;
  padding: 0.4rem 0.85rem;
  white-space: nowrap;
}

/* Narrow cards (phones, two per row) */
@container (max-width: 230px) {
  .card-meta { flex-direction: column; gap: 0.15rem !important; }
  .card-price { flex-direction: column; align-items: flex-start; }
  .card-add { width: 38px; height: 38px; padding: 0; border-radius: 50%; }
  .card-add-label { display: none; }
}
</style>
