<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import api from '@/services/api';
import { useOrdersStore } from '@/stores/ordersStore';
import { useToastStore } from '@/stores/toastStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatOrderPrice, formatDate, resolveImageUrl, onImageError } from '@/utils/formatters';

const { t } = useI18n();
const route = useRoute();
const store = useOrdersStore();
const toast = useToastStore();
const error = ref('');
const paying = ref(false);
const order = computed(() => store.currentOrder);

const stages = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
const stageIndex = computed(() => stages.indexOf(order.value?.status));

async function payWithPaymob() {
  if (!order.value || paying.value) return;
  paying.value = true;
  try {
    const { data } = await api.post('/payments/paymob/intention', { orderId: order.value.id });
    if (data?.data?.checkoutUrl) {
      window.location.assign(data.data.checkoutUrl);
    }
  } catch (err) {
    toast.error(err.friendlyMessage || t('checkout.paymobStartError'));
  } finally {
    paying.value = false;
  }
}

async function cancel() {
  if (!confirm(t('account.confirmCancel'))) return;
  try {
    await store.cancelOrder(order.value.id);
    toast.success(t('status.CANCELLED'));
  } catch (err) { toast.error(err.friendlyMessage); }
}

onMounted(async () => {
  try { await store.fetchOrderById(route.params.id); } catch (err) { error.value = err.friendlyMessage; }
});
</script>

<template>
  <div>
    <router-link to="/account/orders" class="small text-muted-warm text-decoration-none"><i class="bi bi-arrow-left"></i> {{ t('account.allOrders') }}</router-link>
    <LoadingSpinner v-if="store.loading && !order" :label="t('common.loading')" />
    <div v-else-if="error" class="alert alert-danger mt-3">{{ error }}</div>
    <div v-else-if="order" class="mt-2">
      <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div><h4 class="font-serif mb-0">{{ t('account.orderCol') }} {{ order.orderNumber }}</h4><small class="text-muted-warm">{{ t('account.placedOn', { date: formatDate(order.createdAt) }) }}</small></div>
        <div class="d-flex gap-2"><OrderStatusBadge :status="order.status" /><OrderStatusBadge :status="order.paymentStatus" /></div>
      </div>

      <div class="furnova-card p-4 mb-3">
        <h6>{{ t('account.orderTracking') }}</h6>
        <div v-if="order.status === 'CANCELLED'" class="alert alert-danger mb-0 py-2">{{ t('account.orderCancelledMsg') }}</div>
        <div v-else class="d-flex justify-content-between position-relative mt-3">
          <div v-for="(s, i) in stages" :key="s" class="text-center flex-fill small">
            <div class="mx-auto rounded-circle d-flex align-items-center justify-content-center mb-1" :style="{ width: '30px', height: '30px', background: i <= stageIndex ? 'var(--furnova-primary)' : '#e6e1d8', color: '#fff' }"><i v-if="i <= stageIndex" class="bi bi-check"></i></div>
            <span :class="i <= stageIndex ? 'fw-medium' : 'text-muted-warm'">{{ t(`status.${s}`) }}</span>
          </div>
        </div>
        <p v-if="order.trackingNumber" class="small mt-3 mb-0"><i class="bi bi-truck me-1"></i>{{ t('account.trackingNumber') }}: <strong>{{ order.trackingNumber }}</strong></p>
      </div>

      <div class="furnova-card p-4 mb-3">
        <div v-for="i in order.items" :key="i.id" class="d-flex gap-3 align-items-center py-2 border-bottom">
          <img :src="resolveImageUrl(i.productImage)" :alt="i.productName" class="rounded-3" style="width: 64px; height: 64px; object-fit: cover" @error="onImageError" />
          <div class="flex-grow-1"><div class="fw-medium">{{ i.productName }}</div><small class="text-muted-warm">{{ [i.selectedColor, i.selectedSize].filter(Boolean).join(' · ') }} · ×{{ i.quantity }}</small></div>
          <div>{{ formatOrderPrice(i.lineTotal, order) }}</div>
        </div>
        <div class="mt-3 ms-auto small" style="max-width: 280px">
          <div class="d-flex justify-content-between"><span>{{ t('cart.subtotal') }}</span><span>{{ formatOrderPrice(order.subtotal, order) }}</span></div>
          <div v-if="order.discountAmount" class="d-flex justify-content-between text-success"><span>{{ t('cart.discount') }} {{ order.couponCode }}</span><span>−{{ formatOrderPrice(order.discountAmount, order) }}</span></div>
          <div class="d-flex justify-content-between"><span>{{ t('cart.shipping') }}</span><span>{{ formatOrderPrice(order.shippingCost, order) }}</span></div>
          <div class="d-flex justify-content-between"><span>{{ t('cart.tax') }}</span><span>{{ formatOrderPrice(order.taxAmount, order) }}</span></div>
          <div class="d-flex justify-content-between fw-semibold fs-6"><span>{{ t('cart.total') }}</span><span>{{ formatOrderPrice(order.totalAmount, order) }}</span></div>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-md-6"><div class="furnova-card p-3 small h-100"><strong>{{ t('checkout.shippingAddress') }}</strong><br />{{ order.shippingName }}<br />{{ order.shippingStreet }}<br />{{ order.shippingCity }}, {{ order.shippingState }} {{ order.shippingPostalCode }}<br />{{ order.shippingCountry }}</div></div>
        <div class="col-md-6"><div class="furnova-card p-3 small h-100"><strong>{{ t('checkout.payment') }}</strong><br />{{ order.paymentMethod === 'COD' ? t('checkout.cod') : order.paymentMethod === 'PAYMOB' ? 'Paymob' : t('checkout.payOnline') }}<span v-if="order.payment?.cardLast4"> · •••• {{ order.payment.cardLast4 }}</span><div v-if="order.payment?.transactionId" class="text-muted-warm mt-1">TXN: {{ order.payment.transactionId }}</div>{{ t('cart.shipping') }}: {{ order.shippingMethod }}</div></div>
      </div>
      <div class="d-flex flex-wrap gap-2 mt-3">
        <button
          v-if="order.paymentMethod === 'PAYMOB' && ['PENDING', 'FAILED'].includes(order.paymentStatus) && order.status !== 'CANCELLED'"
          type="button"
          class="btn btn-furnova-accent"
          :disabled="paying"
          @click="payWithPaymob"
        >
          <i class="bi bi-shield-check me-1"></i>
          {{ order.paymentStatus === 'FAILED' ? t('checkout.paymobRetry') : t('checkout.paymobNow') }}
        </button>
        <button v-if="['PENDING', 'CONFIRMED'].includes(order.status)" class="btn btn-outline-danger" @click="cancel">{{ t('account.cancelOrder') }}</button>
      </div>
    </div>
  </div>
</template>
