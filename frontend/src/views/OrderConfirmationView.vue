<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useOrdersStore } from '@/stores/ordersStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatPrice } from '@/utils/formatters';

const route = useRoute();
const store = useOrdersStore();
const error = ref('');

onMounted(async () => {
  try { await store.fetchOrderById(route.params.id); } catch (err) { error.value = err.friendlyMessage; }
});
</script>

<template>
  <div class="container py-5" style="max-width: 760px">
    <LoadingSpinner v-if="store.loading" />
    <div v-else-if="error" class="alert alert-danger">{{ error }}</div>
    <div v-else-if="store.currentOrder" class="furnova-card p-4 p-md-5 text-center">
      <div class="mx-auto mb-3 rounded-circle d-flex align-items-center justify-content-center" style="width: 72px; height: 72px; background: #e4efe8"><i class="bi bi-check2 fs-1 text-success"></i></div>
      <h1>Thank you for your order!</h1>
      <p class="text-muted-warm">Order <strong>{{ store.currentOrder.orderNumber }}</strong> has been received.</p>
      <div class="d-flex justify-content-center gap-2 mb-4">
        <OrderStatusBadge :status="store.currentOrder.status" />
        <OrderStatusBadge :status="store.currentOrder.paymentStatus" />
      </div>
      <div class="text-start border rounded-3 p-3 mb-4 small">
        <div v-for="i in store.currentOrder.items" :key="i.id" class="d-flex justify-content-between py-1"><span>{{ i.quantity }} × {{ i.productName }}</span><span>{{ formatPrice(i.lineTotal) }}</span></div>
        <hr />
        <div class="d-flex justify-content-between"><span>Subtotal</span><span>{{ formatPrice(store.currentOrder.subtotal) }}</span></div>
        <div v-if="store.currentOrder.discountAmount" class="d-flex justify-content-between text-success"><span>Discount</span><span>−{{ formatPrice(store.currentOrder.discountAmount) }}</span></div>
        <div class="d-flex justify-content-between"><span>Shipping</span><span>{{ formatPrice(store.currentOrder.shippingCost) }}</span></div>
        <div class="d-flex justify-content-between"><span>Tax</span><span>{{ formatPrice(store.currentOrder.taxAmount) }}</span></div>
        <div class="d-flex justify-content-between fw-semibold fs-6 mt-1"><span>Total</span><span>{{ formatPrice(store.currentOrder.totalAmount) }}</span></div>
      </div>
      <router-link :to="`/account/orders/${store.currentOrder.id}`" class="btn btn-furnova me-2">Track order</router-link>
      <router-link to="/products" class="btn btn-furnova-outline">Continue shopping</router-link>
    </div>
  </div>
</template>
