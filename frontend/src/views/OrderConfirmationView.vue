<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useOrdersStore } from '@/stores/ordersStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatOrderPrice } from '@/utils/formatters';

const { t } = useI18n();
const route = useRoute();
const store = useOrdersStore();
const error = ref('');

onMounted(async () => {
  try { await store.fetchOrderById(route.params.id); } catch (err) { error.value = err.friendlyMessage; }
});
</script>

<template>
  <div class="container py-5" style="max-width: 760px">
    <LoadingSpinner v-if="store.loading" :label="t('common.loading')" />
    <div v-else-if="error" class="alert alert-danger">{{ error }}</div>
    <div v-else-if="store.currentOrder" class="furnova-card p-4 p-md-5 text-center">
      <div class="mx-auto mb-3 rounded-circle d-flex align-items-center justify-content-center" style="width: 72px; height: 72px; background: #e4efe8"><i class="bi bi-check2 fs-1 text-success"></i></div>
      <h1>{{ t('checkout.confirmationTitle') }}</h1>
      <p class="text-muted-warm">{{ t('checkout.confirmationSub', { number: store.currentOrder.orderNumber }) }}</p>
      <div class="d-flex justify-content-center gap-2 mb-4">
        <OrderStatusBadge :status="store.currentOrder.status" />
        <OrderStatusBadge :status="store.currentOrder.paymentStatus" />
      </div>
      <div class="text-start border rounded-3 p-3 mb-4 small">
        <div v-for="i in store.currentOrder.items" :key="i.id" class="d-flex justify-content-between py-1"><span>{{ i.quantity }} × {{ i.productName }}</span><span>{{ formatOrderPrice(i.lineTotal, store.currentOrder) }}</span></div>
        <hr />
        <div class="d-flex justify-content-between"><span>{{ t('cart.subtotal') }}</span><span>{{ formatOrderPrice(store.currentOrder.subtotal, store.currentOrder) }}</span></div>
        <div v-if="store.currentOrder.discountAmount" class="d-flex justify-content-between text-success"><span>{{ t('cart.discount') }}</span><span>−{{ formatOrderPrice(store.currentOrder.discountAmount, store.currentOrder) }}</span></div>
        <div class="d-flex justify-content-between"><span>{{ t('cart.shipping') }}</span><span>{{ formatOrderPrice(store.currentOrder.shippingCost, store.currentOrder) }}</span></div>
        <div class="d-flex justify-content-between"><span>{{ t('cart.tax') }}</span><span>{{ formatOrderPrice(store.currentOrder.taxAmount, store.currentOrder) }}</span></div>
        <div class="d-flex justify-content-between fw-semibold fs-6 mt-1"><span>{{ t('cart.total') }}</span><span>{{ formatOrderPrice(store.currentOrder.totalAmount, store.currentOrder) }}</span></div>
      </div>
      <router-link :to="`/account/orders/${store.currentOrder.id}`" class="btn btn-furnova me-2">{{ t('checkout.trackOrder') }}</router-link>
      <router-link to="/products" class="btn btn-furnova-outline">{{ t('cart.continueShopping') }}</router-link>
    </div>
  </div>
</template>
