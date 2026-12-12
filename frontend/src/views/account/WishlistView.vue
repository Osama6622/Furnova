<script setup>
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useCartStore } from '@/stores/cartStore';
import { useToastStore } from '@/stores/toastStore';
import EmptyState from '@/components/common/EmptyState.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { formatPrice, resolveImageUrl, onImageError } from '@/utils/formatters';

const { t } = useI18n();
const wishlist = useWishlistStore();
const cart = useCartStore();
const toast = useToastStore();

onMounted(() => wishlist.fetchWishlist().catch(() => {}));

async function remove(productId) {
  try { await wishlist.removeItem(productId); toast.success(t('products.wishlistRemoved')); } catch (err) { toast.error(err.friendlyMessage); }
}

async function moveToCart(item) {
  try {
    await cart.addItem(item.product, 1);
    await wishlist.removeItem(item.productId);
    toast.success(t('account.movedToCart'));
  } catch (err) {
    toast.error(err.friendlyMessage);
  }
}
</script>

<template>
  <div>
    <h4 class="font-serif mb-3">{{ t('account.wishlist') }}</h4>
    <LoadingSpinner v-if="wishlist.loading" :label="t('common.loading')" />
    <EmptyState v-else-if="!wishlist.items.length" icon="bi-heart" :title="t('account.wishlistEmpty')" :description="t('account.wishlistEmptyDesc')" :action-label="t('account.exploreProducts')" action-to="/products" />
    <div v-else class="row g-3">
      <div v-for="item in wishlist.items" :key="item.id" class="col-md-6">
        <div class="furnova-card p-3 d-flex gap-3">
          <router-link :to="`/products/${item.product.slug}`"><img :src="resolveImageUrl(item.product.images?.[0]?.url)" :alt="localized(item.product, 'name')" class="rounded-3" style="width: 96px; height: 96px; object-fit: cover" @error="onImageError" /></router-link>
          <div class="flex-grow-1">
            <router-link :to="`/products/${item.product.slug}`" class="fw-medium text-dark text-decoration-none">{{ localized(item.product, 'name') }}</router-link>
            <div>{{ formatPrice(item.product.discountPrice || item.product.price) }}</div>
            <small :class="item.product.stock > 0 ? 'text-success' : 'text-danger'">{{ item.product.stock > 0 ? t('products.inStock') : t('products.outOfStock') }}</small>
            <div class="mt-2 d-flex gap-2">
              <button class="btn btn-sm btn-furnova" :disabled="item.product.stock <= 0" @click="moveToCart(item)">{{ t('account.moveToCart') }}</button>
              <button class="btn btn-sm btn-outline-danger" :aria-label="t('account.delete')" @click="remove(item.productId)"><i class="bi bi-trash"></i></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
