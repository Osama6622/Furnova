<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';
import EmptyState from '@/components/common/EmptyState.vue';
import { formatPrice, resolveImageUrl, onImageError } from '@/utils/formatters';

const { t } = useI18n();
const cart = useCartStore();
const auth = useAuthStore();
const toast = useToastStore();
const router = useRouter();

const code = ref('');
const applying = ref(false);

async function wrap(fn) {
  try { await fn(); } catch (err) { toast.error(err.friendlyMessage); }
}

async function applyCoupon() {
  if (!code.value.trim()) return;
  applying.value = true;
  try {
    const res = await cart.applyCoupon(code.value.trim());
    toast.success(t('cart.couponToast', { amount: formatPrice(res.discountAmount) }));
  } catch (err) {
    toast.error(err.friendlyMessage);
  } finally {
    applying.value = false;
  }
}

function checkout() {
  if (!auth.isAuthenticated) {
    toast.info(t('cart.signInToCheckout'));
    return router.push({ name: 'login', query: { redirect: '/checkout' } });
  }
  router.push({ name: 'checkout' });
}
</script>

<template>
  <div class="container py-4">
    <h1 class="mb-4">{{ t('cart.title') }}</h1>
    <EmptyState v-if="cart.items.length === 0" icon="bi-bag" :title="t('cart.emptyTitle')" :description="t('cart.emptyDesc')" :action-label="t('cart.startShopping')" action-to="/products" />

    <div v-else class="row g-4">
      <div class="col-lg-8">
        <div v-for="item in cart.items" :key="item.id" class="furnova-card p-3 mb-3">
          <div class="row g-3 align-items-center">
            <div class="col-4 col-md-2">
              <router-link :to="`/products/${item.product.slug}`"><img :src="resolveImageUrl(item.product.image)" :alt="localized(item.product, 'name')" class="img-cover rounded-3" style="aspect-ratio: 1" @error="onImageError" /></router-link>
            </div>
            <div class="col-8 col-md-5">
              <router-link :to="`/products/${item.product.slug}`" class="font-serif fs-5 text-dark text-decoration-none">{{ localized(item.product, 'name') }}</router-link>
              <div class="small text-muted-warm">{{ [item.selectedColor, item.selectedSize].filter(Boolean).join(' · ') }}</div>
              <div class="small">{{ formatPrice(item.unitPrice) }} {{ t('cart.each') }}</div>
            </div>
            <div class="col-6 col-md-3">
              <div class="input-group input-group-sm" style="max-width: 130px">
                <button class="btn btn-outline-secondary" aria-label="Decrease quantity" @click="wrap(() => cart.updateQuantity(item.id, item.quantity - 1))">−</button>
                <input :value="item.quantity" type="number" min="1" class="form-control text-center px-0" aria-label="Quantity" @change="wrap(() => cart.updateQuantity(item.id, Number($event.target.value)))" />
                <button class="btn btn-outline-secondary" aria-label="Increase quantity" @click="wrap(() => cart.updateQuantity(item.id, item.quantity + 1))">+</button>
              </div>
            </div>
            <div class="col-6 col-md-2 text-end">
              <div class="fw-semibold">{{ formatPrice(item.unitPrice * item.quantity) }}</div>
              <button class="btn btn-link btn-sm text-danger p-0" @click="wrap(() => cart.removeItem(item.id))"><i class="bi bi-trash"></i> {{ t('cart.remove') }}</button>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        <div class="furnova-card p-4">
          <h5 class="font-serif fs-4">{{ t('cart.summary') }}</h5>
          <div class="d-flex justify-content-between mb-2"><span>{{ t('cart.subtotalItems', { count: cart.itemCount }) }}</span><span>{{ formatPrice(cart.subtotal) }}</span></div>
          <div v-if="cart.couponDiscount" class="d-flex justify-content-between mb-2 text-success"><span>{{ t('cart.discount') }} ({{ cart.appliedCoupon.code }})</span><span>−{{ formatPrice(cart.couponDiscount) }}</span></div>
          <div class="d-flex justify-content-between mb-2"><span>{{ t('cart.shippingStandard') }}</span><span>{{ cart.estimatedShipping ? formatPrice(cart.estimatedShipping) : t('cart.free') }}</span></div>
          <div class="d-flex justify-content-between mb-3"><span>{{ t('cart.estimatedTax') }}</span><span>{{ formatPrice(cart.estimatedTax) }}</span></div>
          <hr />
          <div class="d-flex justify-content-between fs-5 fw-semibold mb-3"><span>{{ t('cart.total') }}</span><span>{{ formatPrice(cart.total) }}</span></div>

          <form v-if="!cart.appliedCoupon" class="input-group mb-3" @submit.prevent="applyCoupon">
            <input v-model="code" class="form-control" :placeholder="t('cart.couponPlaceholder')" :aria-label="t('cart.couponPlaceholder')" />
            <button class="btn btn-furnova-outline" :disabled="applying">{{ t('cart.apply') }}</button>
          </form>
          <div v-else class="alert alert-success py-2 d-flex justify-content-between align-items-center small">
            <span><i class="bi bi-tag me-1"></i>{{ t('cart.couponApplied', { code: cart.appliedCoupon.code }) }}</span>
            <button class="btn btn-sm btn-link text-danger p-0" @click="cart.removeCoupon()">{{ t('cart.remove') }}</button>
          </div>

          <button class="btn btn-furnova w-100 btn-lg" @click="checkout">{{ t('cart.proceedCheckout') }}</button>
          <router-link to="/products" class="btn btn-link w-100 mt-2 text-muted-warm">{{ t('cart.continueShopping') }}</router-link>
          <p class="small text-muted-warm mb-0 mt-2">{{ t('cart.checkoutNote') }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
