<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import api from '@/services/api';
import { useOrdersStore } from '@/stores/ordersStore';
import { useToastStore } from '@/stores/toastStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatOrderPrice } from '@/utils/formatters';

const { t } = useI18n();
const route = useRoute();
const store = useOrdersStore();
const toast = useToastStore();
const error = ref('');
const paying = ref(false);

async function payWithPaymob() {
  if (!store.currentOrder || paying.value) return;
  paying.value = true;
  try {
    const { data } = await api.post('/payments/paymob/intention', { orderId: store.currentOrder.id });
    if (data?.data?.checkoutUrl) {
      window.location.assign(data.data.checkoutUrl);
    }
  } catch (err) {
    toast.error(err.friendlyMessage || t('checkout.paymobStartError'));
  } finally {
    paying.value = false;
  }
}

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
      <div class="d-flex justify-content-center gap-2 mb-3">
        <OrderStatusBadge :status="store.currentOrder.status" />
        <OrderStatusBadge :status="store.currentOrder.paymentStatus" />
      </div>
      <div
        v-if="store.currentOrder.paymentMethod === 'PAYMOB' && store.currentOrder.paymentStatus === 'PENDING'"
        class="alert alert-warning small text-start mb-3"
      >
        {{ t('checkout.paymobPendingBanner') }}
      </div>
      <div
        v-else-if="store.currentOrder.paymentMethod === 'PAYMOB' && store.currentOrder.paymentStatus === 'FAILED'"
        class="alert alert-danger small text-start mb-3"
      >
        {{ t('checkout.paymobFailedBanner') }}
      </div>
      <button
        v-if="store.currentOrder.paymentMethod === 'PAYMOB' && ['PENDING', 'FAILED'].includes(store.currentOrder.paymentStatus) && store.currentOrder.status !== 'CANCELLED'"
        type="button"
        class="btn btn-furnova-accent mb-4"
        :disabled="paying"
        @click="payWithPaymob"
      >
        <i class="bi bi-shield-check me-1"></i>
        {{ store.currentOrder.paymentStatus === 'FAILED' ? t('checkout.paymobRetry') : t('checkout.paymobNow') }}
      </button>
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
