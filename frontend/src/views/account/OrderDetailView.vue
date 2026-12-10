<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useOrdersStore } from '@/stores/ordersStore';
import { useToastStore } from '@/stores/toastStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatPrice, formatDate, resolveImageUrl, onImageError } from '@/utils/formatters';

const route = useRoute();
const store = useOrdersStore();
const toast = useToastStore();
const error = ref('');
const order = computed(() => store.currentOrder);

const stages = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
const stageIndex = computed(() => stages.indexOf(order.value?.status));

async function cancel() {
  if (!confirm('Cancel this order?')) return;
  try { await store.cancelOrder(order.value.id); toast.success('Order cancelled.'); } catch (err) { toast.error(err.friendlyMessage); }
}

onMounted(async () => {
  try { await store.fetchOrderById(route.params.id); } catch (err) { error.value = err.friendlyMessage; }
});
</script>

<template>
  <div>
    <router-link to="/account/orders" class="small text-muted-warm text-decoration-none"><i class="bi bi-arrow-left"></i> All orders</router-link>
    <LoadingSpinner v-if="store.loading && !order" />
    <div v-else-if="error" class="alert alert-danger mt-3">{{ error }}</div>
    <div v-else-if="order" class="mt-2">
      <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div><h4 class="font-serif mb-0">Order {{ order.orderNumber }}</h4><small class="text-muted-warm">Placed {{ formatDate(order.createdAt) }}</small></div>
        <div class="d-flex gap-2"><OrderStatusBadge :status="order.status" /><OrderStatusBadge :status="order.paymentStatus" /></div>
      </div>

      <div class="furnova-card p-4 mb-3">
        <h6>Order tracking</h6>
        <div v-if="order.status === 'CANCELLED'" class="alert alert-danger mb-0 py-2">This order was cancelled.</div>
        <div v-else class="d-flex justify-content-between position-relative mt-3">
          <div v-for="(s, i) in stages" :key="s" class="text-center flex-fill small">
            <div class="mx-auto rounded-circle d-flex align-items-center justify-content-center mb-1" :style="{ width: '30px', height: '30px', background: i <= stageIndex ? 'var(--furnova-primary)' : '#e6e1d8', color: '#fff' }"><i v-if="i <= stageIndex" class="bi bi-check"></i></div>
            <span :class="i <= stageIndex ? 'fw-medium' : 'text-muted-warm'">{{ s.charAt(0) + s.slice(1).toLowerCase() }}</span>
          </div>
        </div>
        <p v-if="order.trackingNumber" class="small mt-3 mb-0"><i class="bi bi-truck me-1"></i>Tracking number: <strong>{{ order.trackingNumber }}</strong></p>
      </div>

      <div class="furnova-card p-4 mb-3">
        <div v-for="i in order.items" :key="i.id" class="d-flex gap-3 align-items-center py-2 border-bottom">
          <img :src="resolveImageUrl(i.productImage)" :alt="i.productName" class="rounded-3" style="width: 64px; height: 64px; object-fit: cover" @error="onImageError" />
          <div class="flex-grow-1"><div class="fw-medium">{{ i.productName }}</div><small class="text-muted-warm">{{ [i.selectedColor, i.selectedSize].filter(Boolean).join(' · ') }} · Qty {{ i.quantity }}</small></div>
          <div>{{ formatPrice(i.lineTotal) }}</div>
        </div>
        <div class="mt-3 ms-auto small" style="max-width: 280px">
          <div class="d-flex justify-content-between"><span>Subtotal</span><span>{{ formatPrice(order.subtotal) }}</span></div>
          <div v-if="order.discountAmount" class="d-flex justify-content-between text-success"><span>Discount {{ order.couponCode }}</span><span>−{{ formatPrice(order.discountAmount) }}</span></div>
          <div class="d-flex justify-content-between"><span>Shipping</span><span>{{ formatPrice(order.shippingCost) }}</span></div>
          <div class="d-flex justify-content-between"><span>Tax</span><span>{{ formatPrice(order.taxAmount) }}</span></div>
          <div class="d-flex justify-content-between fw-semibold fs-6"><span>Total</span><span>{{ formatPrice(order.totalAmount) }}</span></div>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-md-6"><div class="furnova-card p-3 small h-100"><strong>Shipping address</strong><br />{{ order.shippingName }}<br />{{ order.shippingStreet }}<br />{{ order.shippingCity }}, {{ order.shippingState }} {{ order.shippingPostalCode }}<br />{{ order.shippingCountry }}</div></div>
        <div class="col-md-6"><div class="furnova-card p-3 small h-100"><strong>Payment</strong><br />{{ order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Online (simulated)' }}<span v-if="order.payment?.cardLast4"> · •••• {{ order.payment.cardLast4 }}</span><br />Shipping: {{ order.shippingMethod }}</div></div>
      </div>
      <button v-if="['PENDING', 'CONFIRMED'].includes(order.status)" class="btn btn-outline-danger mt-3" @click="cancel">Cancel order</button>
    </div>
  </div>
</template>
