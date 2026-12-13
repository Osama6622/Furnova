<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import { useProductsStore } from '@/stores/productsStore';
import { useCartStore } from '@/stores/cartStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';
import StarRating from '@/components/common/StarRating.vue';
import ProductCard from '@/components/common/ProductCard.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { formatPrice, formatDate, resolveImageUrl, onImageError, discountPercent } from '@/utils/formatters';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const store = useProductsStore();
const cart = useCartStore();
const wishlist = useWishlistStore();
const auth = useAuthStore();
const toast = useToastStore();

const activeImage = ref(0);
const quantity = ref(1);
const color = ref('');
const size = ref('');
const adding = ref(false);
const notFound = ref(false);
const review = ref({ rating: 5, title: '', comment: '' });
const submittingReview = ref(false);

const product = computed(() => store.currentProduct);
const displayName = computed(() => localized(product.value, 'name'));
const displayShort = computed(() => localized(product.value, 'shortDesc'));
const displayDesc = computed(() => localized(product.value, 'description'));
const displayCategory = computed(() => localized(product.value?.category, 'name'));
const images = computed(() => (product.value?.images?.length ? product.value.images : [{ url: null }]));
const pct = computed(() => (product.value ? discountPercent(product.value.price, product.value.discountPrice) : 0));
const specs = computed(() => {
  const p = product.value;
  if (!p) return [];
  const base = [
    [t('productDetail.specLabels.brand'), p.brand?.name],
    [t('productDetail.specLabels.material'), p.material],
    [t('productDetail.specLabels.dimensions'), p.dimensions],
    [t('productDetail.specLabels.weight'), p.weight],
    [t('productDetail.specLabels.warranty'), p.warranty],
    [t('productDetail.specLabels.sku'), p.sku],
  ].filter(([, v]) => v);
  return [...base, ...Object.entries(p.specifications || {})];
});
const recent = computed(() => store.recentlyViewed.filter((r) => r.id !== product.value?.id).slice(0, 4));
const inWishlist = computed(() => product.value && wishlist.isInWishlist(product.value.id));

async function load() {
  notFound.value = false;
  activeImage.value = 0;
  quantity.value = 1;
  try {
    await store.fetchProductById(route.params.slug);
    color.value = product.value.colors?.[0] || '';
    size.value = product.value.sizes?.[0] || '';
  } catch (err) {
    if (err.response?.status === 404) notFound.value = true;
  }
}

async function addToCart() {
  adding.value = true;
  try {
    await cart.addItem(product.value, quantity.value, color.value, size.value);
    toast.success(t('products.addedToast', { name: displayName.value }));
  } catch (err) {
    toast.error(err.friendlyMessage);
  } finally {
    adding.value = false;
  }
}

async function buyNow() {
  await addToCart();
  router.push({ name: 'checkout' });
}

async function toggleWishlist() {
  if (!auth.isAuthenticated) {
    toast.info(t('products.wishlistLoginToast'));
    return router.push({ name: 'login', query: { redirect: route.fullPath } });
  }
  try {
    const added = await wishlist.toggleWishlist(product.value.id);
    toast.success(added ? t('products.wishlistAdded') : t('products.wishlistRemoved'));
  } catch (err) {
    toast.error(err.friendlyMessage);
  }
}

async function submitReview() {
  if (!auth.isAuthenticated) {
    return router.push({ name: 'login', query: { redirect: route.fullPath } });
  }
  submittingReview.value = true;
  try {
    await store.submitReview(product.value.id, review.value);
    toast.success(t('productDetail.reviewPublished'));
    review.value = { rating: 5, title: '', comment: '' };
  } catch (err) {
    toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage);
  } finally {
    submittingReview.value = false;
  }
}

watch(() => route.params.slug, (s) => { if (s && route.name === 'product') load(); });
onMounted(load);
</script>

<template>
  <div class="container py-4">
    <LoadingSpinner v-if="store.loading && !product" :label="t('productDetail.loading')" />
    <div v-else-if="notFound" class="text-center py-5">
      <h2>{{ t('productDetail.notFound') }}</h2>
      <router-link to="/products" class="btn btn-furnova mt-3">{{ t('productDetail.backToProducts') }}</router-link>
    </div>
    <div v-else-if="store.error && !product" class="alert alert-danger">{{ store.error }}</div>

    <template v-else-if="product">
      <nav class="small mb-3 text-muted-warm">
        <router-link to="/" class="text-muted-warm text-decoration-none">{{ t('products.home') }}</router-link> /
        <router-link :to="{ name: 'products', query: { category: product.category.slug } }" class="text-muted-warm text-decoration-none">{{ displayCategory }}</router-link> /
        <span class="text-dark">{{ displayName }}</span>
      </nav>

      <div class="row g-4 g-lg-5">
        <div class="col-lg-7">
          <div class="furnova-card overflow-hidden mb-3" style="aspect-ratio: 4/3">
            <img :src="resolveImageUrl(images[activeImage]?.url)" :alt="displayName" class="img-cover" @error="onImageError" />
          </div>
          <div class="d-flex gap-2 flex-wrap">
            <button v-for="(img, i) in images" :key="i" class="p-0 border rounded-3 overflow-hidden bg-white thumb" :class="{ active: i === activeImage }" style="width: 84px; height: 64px" :aria-label="`Image ${i + 1}`" @click="activeImage = i">
              <img :src="resolveImageUrl(img.url)" alt="" class="img-cover" @error="onImageError" />
            </button>
          </div>
        </div>

        <div class="col-lg-5">
          <span class="eyebrow">{{ product.brand.name }}</span>
          <h1 class="display-6 mt-1">{{ displayName }}</h1>
          <StarRating :rating="product.avgRating" :count="product.reviewCount" size="1rem" />
          <div class="d-flex align-items-baseline gap-3 my-3">
            <span class="fs-2 fw-semibold">{{ formatPrice(product.discountPrice || product.price) }}</span>
            <template v-if="product.discountPrice">
              <span class="text-muted-warm text-decoration-line-through fs-5">{{ formatPrice(product.price) }}</span>
              <span class="badge bg-dark rounded-pill">{{ t('productDetail.savePct', { pct }) }}</span>
            </template>
          </div>
          <p class="text-muted-warm">{{ displayShort }}</p>

          <div v-if="product.colors?.length" class="mb-3">
            <label class="form-label">{{ t('productDetail.color') }}: <strong>{{ color }}</strong></label>
            <div class="d-flex flex-wrap gap-2">
              <button v-for="c in product.colors" :key="c" class="btn btn-sm" :class="color === c ? 'btn-dark' : 'btn-outline-secondary'" @click="color = c">{{ c }}</button>
            </div>
          </div>
          <div v-if="product.sizes?.length" class="mb-3">
            <label class="form-label">{{ t('productDetail.size') }}: <strong>{{ size }}</strong></label>
            <div class="d-flex flex-wrap gap-2">
              <button v-for="s in product.sizes" :key="s" class="btn btn-sm" :class="size === s ? 'btn-dark' : 'btn-outline-secondary'" @click="size = s">{{ s }}</button>
            </div>
          </div>

          <p class="mb-3">
            <span class="badge rounded-pill" :class="product.stock > 5 ? 'bg-success-subtle text-success-emphasis' : product.stock > 0 ? 'bg-warning-subtle text-warning-emphasis' : 'bg-danger-subtle text-danger-emphasis'">
              {{ product.stock > 5 ? t('products.inStock') : product.stock > 0 ? t('products.onlyLeft', { count: product.stock }) : t('products.outOfStock') }}
            </span>
          </p>

          <div class="buy-row mb-3">
            <div class="qty" role="group" :aria-label="t('cart.title')">
              <button type="button" aria-label="Decrease" :disabled="quantity <= 1" @click="quantity = Math.max(1, quantity - 1)"><i class="bi bi-dash"></i></button>
              <input v-model.number="quantity" type="number" min="1" :max="product.stock" inputmode="numeric" aria-label="Quantity" />
              <button type="button" aria-label="Increase" :disabled="quantity >= product.stock" @click="quantity = Math.min(product.stock, quantity + 1)"><i class="bi bi-plus"></i></button>
            </div>
            <button class="btn btn-furnova buy-add" :disabled="product.stock <= 0 || adding" @click="addToCart">
              <i class="bi bi-bag-plus"></i><span>{{ adding ? t('products.adding') : t('products.addToCart') }}</span>
            </button>
            <button class="btn btn-outline-dark buy-wish" :aria-label="inWishlist ? 'Remove from wishlist' : 'Add to wishlist'" @click="toggleWishlist">
              <i class="bi" :class="inWishlist ? 'bi-heart-fill text-danger' : 'bi-heart'"></i>
            </button>
          </div>
          <button class="btn btn-furnova-outline w-100 mb-4" :disabled="product.stock <= 0" @click="buyNow">{{ t('productDetail.buyNow') }}</button>

          <ul class="list-unstyled small text-muted-warm d-grid gap-2">
            <li><i class="bi bi-truck me-2"></i>{{ t('footer.freeDelivery', { amount: formatPrice(1000) }) }}</li>
            <li><i class="bi bi-arrow-repeat me-2"></i>{{ t('footer.returns') }}</li>
            <li><i class="bi bi-shield-check me-2"></i>{{ product.warranty || t('footer.warranty') }}</li>
          </ul>
        </div>
      </div>

      <div class="row g-4 g-lg-5 mt-2">
        <div class="col-lg-6">
          <h3>{{ t('productDetail.description') }}</h3>
          <p class="text-muted-warm">{{ displayDesc }}</p>
        </div>
        <div class="col-lg-6">
          <h3>{{ t('productDetail.specifications') }}</h3>
          <table class="table table-sm specs-table"><tbody>
            <tr v-for="[k, v] in specs" :key="k"><th class="fw-medium">{{ k }}</th><td>{{ v }}</td></tr>
          </tbody></table>
        </div>
      </div>

      <section class="mt-5">
        <h3>{{ t('productDetail.reviews') }}</h3>
        <div class="row g-4">
          <div class="col-lg-7">
            <p v-if="!product.reviews?.length" class="text-muted-warm">{{ t('productDetail.noReviews') }}</p>
            <div v-for="r in product.reviews" :key="r.id" class="furnova-card p-3 mb-3">
              <div class="d-flex justify-content-between">
                <StarRating :rating="r.rating" />
                <small class="text-muted-warm">{{ formatDate(r.createdAt) }}</small>
              </div>
              <h6 class="mt-2 mb-1">{{ r.title }}</h6>
              <p class="small mb-1">{{ r.comment }}</p>
              <small class="text-muted-warm">{{ r.user.firstName }} {{ r.user.lastName?.charAt(0) }}.
                <span v-if="r.isVerified" class="badge badge-soft ms-1"><i class="bi bi-patch-check"></i> {{ t('productDetail.verifiedPurchase') }}</span></small>
            </div>
          </div>
          <div class="col-lg-5">
            <form class="furnova-card p-3" @submit.prevent="submitReview">
              <h6>{{ t('productDetail.writeReview') }}</h6>
              <div v-if="!auth.isAuthenticated" class="small text-muted-warm mb-2">
                <router-link :to="{ name: 'login', query: { redirect: route.fullPath } }">{{ t('productDetail.signInToReview') }}</router-link>
              </div>
              <label class="form-label">{{ t('productDetail.rating') }}</label>
              <select v-model.number="review.rating" class="form-select mb-2">
                <option v-for="n in [5, 4, 3, 2, 1]" :key="n" :value="n">{{ n === 1 ? t('productDetail.star') : t('productDetail.stars', { n }) }}</option>
              </select>
              <input v-model="review.title" class="form-control mb-2" :placeholder="t('productDetail.reviewTitlePlaceholder')" />
              <textarea v-model="review.comment" class="form-control mb-2" rows="3" required minlength="5" :placeholder="t('productDetail.reviewCommentPlaceholder')"></textarea>
              <button class="btn btn-furnova w-100" :disabled="submittingReview">{{ submittingReview ? t('productDetail.submitting') : t('productDetail.submitReview') }}</button>
            </form>
          </div>
        </div>
      </section>

      <section v-if="store.relatedProducts.length" class="mt-5">
        <h3 class="mb-3">{{ t('productDetail.related') }}</h3>
        <div class="row g-4"><div v-for="p in store.relatedProducts" :key="p.id" class="col-12 col-sm-6 col-lg-3"><ProductCard :product="p" /></div></div>
      </section>

      <section v-if="recent.length" class="mt-5">
        <h3 class="mb-3">{{ t('productDetail.recentlyViewed') }}</h3>
        <div class="row g-4"><div v-for="p in recent" :key="p.id" class="col-12 col-sm-6 col-lg-3"><ProductCard :product="p" /></div></div>
      </section>
    </template>
  </div>
</template>

<style scoped lang="scss">
.thumb.active { border-color: var(--furnova-secondary) !important; box-shadow: 0 0 0 2px var(--furnova-secondary); }

.buy-row {
  display: flex;
  gap: 0.5rem;
  align-items: stretch;
}
.qty {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  height: 46px;
  border: 1px solid #d5cfc4;
  border-radius: 0.5rem;
  background: #fff;
  overflow: hidden;
  button {
    width: 38px;
    height: 100%;
    border: 0;
    background: transparent;
    color: var(--furnova-primary);
    font-size: 1.05rem;
    &:hover:not(:disabled) { background: var(--furnova-sand); }
    &:disabled { opacity: 0.35; }
  }
  input {
    width: 42px;
    height: 100%;
    border: 0;
    text-align: center;
    font-weight: 600;
    -moz-appearance: textfield;
    &::-webkit-outer-spin-button,
    &::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
    &:focus { outline: none; background: #faf8f4; }
  }
}
.buy-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  flex: 1 1 auto;
  min-width: 0;
  height: 46px;
  padding: 0 1rem;
  white-space: nowrap;
  span { overflow: hidden; text-overflow: ellipsis; }
}
.buy-wish {
  flex-shrink: 0;
  width: 46px;
  height: 46px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.specs-table th { width: 40%; text-transform: none; letter-spacing: 0; font-size: 0.9rem; }
.specs-table td { word-break: break-word; }
</style>
