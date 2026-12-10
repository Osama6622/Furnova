<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useProductsStore } from '@/stores/productsStore';
import { useCartStore } from '@/stores/cartStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';
import StarRating from '@/components/common/StarRating.vue';
import ProductCard from '@/components/common/ProductCard.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { formatPrice, formatDate, resolveImageUrl, onImageError, discountPercent } from '@/utils/formatters';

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
const images = computed(() => product.value?.images?.length ? product.value.images : [{ url: null }]);
const pct = computed(() => (product.value ? discountPercent(product.value.price, product.value.discountPrice) : 0));
const specs = computed(() => {
  const p = product.value;
  if (!p) return [];
  const base = [
    ['Brand', p.brand?.name], ['Material', p.material], ['Dimensions', p.dimensions],
    ['Weight', p.weight], ['Warranty', p.warranty], ['SKU', p.sku],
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
    // Snapshot recently viewed before the store adds the current product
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
    toast.success('Added to your cart.');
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
    toast.info('Please sign in to use your wishlist.');
    return router.push({ name: 'login', query: { redirect: route.fullPath } });
  }
  try {
    const added = await wishlist.toggleWishlist(product.value.id);
    toast.success(added ? 'Saved to wishlist.' : 'Removed from wishlist.');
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
    toast.success('Thank you! Your review was published.');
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
    <LoadingSpinner v-if="store.loading && !product" label="Loading product…" />
    <div v-else-if="notFound" class="text-center py-5">
      <h2>Product not found</h2>
      <router-link to="/products" class="btn btn-furnova mt-3">Back to products</router-link>
    </div>
    <div v-else-if="store.error && !product" class="alert alert-danger">{{ store.error }}</div>

    <template v-else-if="product">
      <nav class="small mb-3 text-muted-warm">
        <router-link to="/" class="text-muted-warm text-decoration-none">Home</router-link> /
        <router-link :to="{ name: 'products', query: { category: product.category.slug } }" class="text-muted-warm text-decoration-none">{{ product.category.name }}</router-link> /
        <span class="text-dark">{{ product.name }}</span>
      </nav>

      <div class="row g-5">
        <div class="col-lg-7">
          <div class="furnova-card overflow-hidden mb-3" style="aspect-ratio: 4/3">
            <img :src="resolveImageUrl(images[activeImage]?.url)" :alt="product.name" class="img-cover" @error="onImageError" />
          </div>
          <div class="d-flex gap-2 flex-wrap">
            <button v-for="(img, i) in images" :key="i" class="p-0 border rounded-3 overflow-hidden bg-white thumb" :class="{ active: i === activeImage }" style="width: 84px; height: 64px" :aria-label="`Image ${i + 1}`" @click="activeImage = i">
              <img :src="resolveImageUrl(img.url)" alt="" class="img-cover" @error="onImageError" />
            </button>
          </div>
        </div>

        <div class="col-lg-5">
          <span class="eyebrow">{{ product.brand.name }}</span>
          <h1 class="display-6 mt-1">{{ product.name }}</h1>
          <StarRating :rating="product.avgRating" :count="product.reviewCount" size="1rem" />
          <div class="d-flex align-items-baseline gap-3 my-3">
            <span class="fs-2 fw-semibold">{{ formatPrice(product.discountPrice || product.price) }}</span>
            <template v-if="product.discountPrice">
              <span class="text-muted-warm text-decoration-line-through fs-5">{{ formatPrice(product.price) }}</span>
              <span class="badge bg-dark rounded-pill">Save {{ pct }}%</span>
            </template>
          </div>
          <p class="text-muted-warm">{{ product.shortDesc }}</p>

          <div v-if="product.colors?.length" class="mb-3">
            <label class="form-label">Colour: <strong>{{ color }}</strong></label>
            <div class="d-flex flex-wrap gap-2">
              <button v-for="c in product.colors" :key="c" class="btn btn-sm" :class="color === c ? 'btn-dark' : 'btn-outline-secondary'" @click="color = c">{{ c }}</button>
            </div>
          </div>
          <div v-if="product.sizes?.length" class="mb-3">
            <label class="form-label">Size: <strong>{{ size }}</strong></label>
            <div class="d-flex flex-wrap gap-2">
              <button v-for="s in product.sizes" :key="s" class="btn btn-sm" :class="size === s ? 'btn-dark' : 'btn-outline-secondary'" @click="size = s">{{ s }}</button>
            </div>
          </div>

          <p class="mb-3">
            <span class="badge rounded-pill" :class="product.stock > 5 ? 'bg-success-subtle text-success-emphasis' : product.stock > 0 ? 'bg-warning-subtle text-warning-emphasis' : 'bg-danger-subtle text-danger-emphasis'">
              {{ product.stock > 5 ? 'In stock' : product.stock > 0 ? `Only ${product.stock} left` : 'Out of stock' }}
            </span>
          </p>

          <div class="d-flex gap-2 mb-3">
            <div class="input-group" style="width: 140px">
              <button class="btn btn-outline-secondary" aria-label="Decrease" @click="quantity = Math.max(1, quantity - 1)">−</button>
              <input v-model.number="quantity" type="number" min="1" :max="product.stock" class="form-control text-center px-0" aria-label="Quantity" />
              <button class="btn btn-outline-secondary" aria-label="Increase" @click="quantity = Math.min(product.stock, quantity + 1)">+</button>
            </div>
            <button class="btn btn-furnova flex-grow-1" :disabled="product.stock <= 0 || adding" @click="addToCart"><i class="bi bi-bag-plus me-2"></i>{{ adding ? 'Adding…' : 'Add to cart' }}</button>
            <button class="btn btn-outline-dark" :aria-label="inWishlist ? 'Remove from wishlist' : 'Add to wishlist'" @click="toggleWishlist">
              <i class="bi" :class="inWishlist ? 'bi-heart-fill text-danger' : 'bi-heart'"></i>
            </button>
          </div>
          <button class="btn btn-furnova-outline w-100 mb-4" :disabled="product.stock <= 0" @click="buyNow">Buy now</button>

          <ul class="list-unstyled small text-muted-warm d-grid gap-2">
            <li><i class="bi bi-truck me-2"></i>Free standard delivery over $1,000</li>
            <li><i class="bi bi-arrow-repeat me-2"></i>30-day returns</li>
            <li><i class="bi bi-shield-check me-2"></i>{{ product.warranty || 'Manufacturer warranty' }}</li>
          </ul>
        </div>
      </div>

      <div class="row g-5 mt-2">
        <div class="col-lg-6">
          <h3>Description</h3>
          <p class="text-muted-warm">{{ product.description }}</p>
        </div>
        <div class="col-lg-6">
          <h3>Specifications</h3>
          <table class="table table-sm"><tbody>
            <tr v-for="[k, v] in specs" :key="k"><th class="fw-medium text-capitalize" style="width: 40%; text-transform: none; letter-spacing: 0; font-size: 0.9rem">{{ k }}</th><td>{{ v }}</td></tr>
          </tbody></table>
        </div>
      </div>

      <section class="mt-5">
        <h3>Customer reviews</h3>
        <div class="row g-4">
          <div class="col-lg-7">
            <p v-if="!product.reviews?.length" class="text-muted-warm">No reviews yet — be the first.</p>
            <div v-for="r in product.reviews" :key="r.id" class="furnova-card p-3 mb-3">
              <div class="d-flex justify-content-between">
                <StarRating :rating="r.rating" />
                <small class="text-muted-warm">{{ formatDate(r.createdAt) }}</small>
              </div>
              <h6 class="mt-2 mb-1">{{ r.title }}</h6>
              <p class="small mb-1">{{ r.comment }}</p>
              <small class="text-muted-warm">{{ r.user.firstName }} {{ r.user.lastName?.charAt(0) }}.
                <span v-if="r.isVerified" class="badge badge-soft ms-1"><i class="bi bi-patch-check"></i> Verified purchase</span></small>
            </div>
          </div>
          <div class="col-lg-5">
            <form class="furnova-card p-3" @submit.prevent="submitReview">
              <h6>Write a review</h6>
              <div v-if="!auth.isAuthenticated" class="small text-muted-warm mb-2">Please <router-link :to="{ name: 'login', query: { redirect: route.fullPath } }">sign in</router-link> to review.</div>
              <label class="form-label">Rating</label>
              <select v-model.number="review.rating" class="form-select mb-2">
                <option v-for="n in [5, 4, 3, 2, 1]" :key="n" :value="n">{{ n }} star{{ n > 1 ? 's' : '' }}</option>
              </select>
              <input v-model="review.title" class="form-control mb-2" placeholder="Title (optional)" />
              <textarea v-model="review.comment" class="form-control mb-2" rows="3" required minlength="5" placeholder="Share your experience"></textarea>
              <button class="btn btn-furnova w-100" :disabled="submittingReview">{{ submittingReview ? 'Submitting…' : 'Submit review' }}</button>
            </form>
          </div>
        </div>
      </section>

      <section v-if="store.relatedProducts.length" class="mt-5">
        <h3 class="mb-3">You may also like</h3>
        <div class="row g-4"><div v-for="p in store.relatedProducts" :key="p.id" class="col-6 col-lg-3"><ProductCard :product="p" /></div></div>
      </section>

      <section v-if="recent.length" class="mt-5">
        <h3 class="mb-3">Recently viewed</h3>
        <div class="row g-4"><div v-for="p in recent" :key="p.id" class="col-6 col-lg-3"><ProductCard :product="p" /></div></div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.thumb.active { border-color: var(--furnova-secondary) !important; box-shadow: 0 0 0 2px var(--furnova-secondary); }
</style>
