<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';
import EmptyState from '@/components/common/EmptyState.vue';
import { formatPrice, resolveImageUrl, onImageError } from '@/utils/formatters';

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
    toast.success(`Coupon applied: you save ${formatPrice(res.discountAmount)}.`);
  } catch (err) {
    toast.error(err.friendlyMessage);
  } finally {
    applying.value = false;
  }
}

function checkout() {
  if (!auth.isAuthenticated) {
    toast.info('Please sign in to complete your order. Your cart will be saved.');
    return router.push({ name: 'login', query: { redirect: '/checkout' } });
  }
  router.push({ name: 'checkout' });
}
</script>

<template>
  <div class="container py-4">
    <h1 class="mb-4">Shopping Cart</h1>
    <EmptyState v-if="cart.items.length === 0" icon="bi-bag" title="Your cart is empty" description="Discover pieces you'll love and add them to your cart." action-label="Start shopping" action-to="/products" />

    <div v-else class="row g-4">
      <div class="col-lg-8">
        <div v-for="item in cart.items" :key="item.id" class="furnova-card p-3 mb-3">
          <div class="row g-3 align-items-center">
            <div class="col-4 col-md-2">
              <router-link :to="`/products/${item.product.slug}`"><img :src="resolveImageUrl(item.product.image)" :alt="item.product.name" class="img-cover rounded-3" style="aspect-ratio: 1" @error="onImageError" /></router-link>
            </div>
            <div class="col-8 col-md-5">
              <router-link :to="`/products/${item.product.slug}`" class="font-serif fs-5 text-dark text-decoration-none">{{ item.product.name }}</router-link>
              <div class="small text-muted-warm">{{ [item.selectedColor, item.selectedSize].filter(Boolean).join(' · ') }}</div>
              <div class="small">{{ formatPrice(item.unitPrice) }} each</div>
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
              <button class="btn btn-link btn-sm text-danger p-0" @click="wrap(() => cart.removeItem(item.id))"><i class="bi bi-trash"></i> Remove</button>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        <div class="furnova-card p-4">
          <h5 class="font-serif fs-4">Order summary</h5>
          <div class="d-flex justify-content-between mb-2"><span>Subtotal ({{ cart.itemCount }} items)</span><span>{{ formatPrice(cart.subtotal) }}</span></div>
          <div v-if="cart.couponDiscount" class="d-flex justify-content-between mb-2 text-success"><span>Discount ({{ cart.appliedCoupon.code }})</span><span>−{{ formatPrice(cart.couponDiscount) }}</span></div>
          <div class="d-flex justify-content-between mb-2"><span>Shipping (standard)</span><span>{{ cart.estimatedShipping ? formatPrice(cart.estimatedShipping) : 'Free' }}</span></div>
          <div class="d-flex justify-content-between mb-3"><span>Estimated tax (8%)</span><span>{{ formatPrice(cart.estimatedTax) }}</span></div>
          <hr />
          <div class="d-flex justify-content-between fs-5 fw-semibold mb-3"><span>Total</span><span>{{ formatPrice(cart.total) }}</span></div>

          <form v-if="!cart.appliedCoupon" class="input-group mb-3" @submit.prevent="applyCoupon">
            <input v-model="code" class="form-control" placeholder="Coupon code" aria-label="Coupon code" />
            <button class="btn btn-furnova-outline" :disabled="applying">Apply</button>
          </form>
          <div v-else class="alert alert-success py-2 d-flex justify-content-between align-items-center small">
            <span><i class="bi bi-tag me-1"></i>{{ cart.appliedCoupon.code }} applied</span>
            <button class="btn btn-sm btn-link text-danger p-0" @click="cart.removeCoupon()">Remove</button>
          </div>

          <button class="btn btn-furnova w-100 btn-lg" @click="checkout">Proceed to checkout</button>
          <router-link to="/products" class="btn btn-link w-100 mt-2 text-muted-warm">Continue shopping</router-link>
          <p class="small text-muted-warm mb-0 mt-2">Final totals are calculated securely at checkout. Try <strong>WELCOME10</strong> or <strong>SAVE50</strong>.</p>
        </div>
      </div>
    </div>
  </div>
</template>
