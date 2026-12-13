<script setup>
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useOrdersStore } from '@/stores/ordersStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatOrderPrice, formatDate } from '@/utils/formatters';

const { t } = useI18n();
const store = useOrdersStore();
onMounted(() => store.fetchMyOrders().catch(() => {}));
</script>

<template>
  <div>
    <h4 class="font-serif mb-3">{{ t('account.orders') }}</h4>
    <LoadingSpinner v-if="store.loading" :label="t('common.loading')" />
    <EmptyState v-else-if="!store.orders.length" icon="bi-box-seam" :title="t('account.noOrders')" :description="t('account.noOrdersDesc')" :action-label="t('cart.startShopping')" action-to="/products" />
    <template v-else>
      <!-- Phones: one card per order -->
      <div class="d-grid gap-2 d-md-none">
        <router-link
          v-for="o in store.orders"
          :key="o.id"
          :to="`/account/orders/${o.id}`"
          class="furnova-card order-card p-3 text-decoration-none text-dark"
        >
          <div class="d-flex justify-content-between align-items-start gap-2">
            <div class="min-w-0">
              <div class="fw-semibold text-truncate">{{ o.orderNumber }}</div>
              <small class="text-muted-warm">{{ formatDate(o.createdAt) }} · {{ t('account.itemsCol') }}: {{ o.items.length }}</small>
            </div>
            <div class="fw-semibold text-nowrap">{{ formatOrderPrice(o.totalAmount, o) }}</div>
          </div>
          <div class="d-flex justify-content-between align-items-center mt-2">
            <div class="d-flex flex-wrap gap-1">
              <OrderStatusBadge :status="o.status" />
              <OrderStatusBadge :status="o.paymentStatus" />
            </div>
            <i class="bi bi-chevron-right text-muted-warm order-chevron"></i>
          </div>
        </router-link>
      </div>

      <!-- Tablet & desktop: table -->
      <div class="furnova-card p-2 table-responsive d-none d-md-block">
        <table class="table mb-0">
          <thead><tr><th>{{ t('account.orderCol') }}</th><th>{{ t('account.dateCol') }}</th><th>{{ t('account.itemsCol') }}</th><th>{{ t('account.statusCol') }}</th><th>{{ t('account.paymentCol') }}</th><th class="text-end">{{ t('account.totalCol') }}</th><th></th></tr></thead>
          <tbody>
            <tr v-for="o in store.orders" :key="o.id">
              <td class="fw-medium">{{ o.orderNumber }}</td>
              <td>{{ formatDate(o.createdAt) }}</td>
              <td>{{ o.items.length }}</td>
              <td><OrderStatusBadge :status="o.status" /></td>
              <td><OrderStatusBadge :status="o.paymentStatus" /></td>
              <td class="text-end">{{ formatOrderPrice(o.totalAmount, o) }}</td>
              <td class="text-end"><router-link :to="`/account/orders/${o.id}`" class="btn btn-sm btn-furnova-outline">{{ t('account.details') }}</router-link></td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<style scoped>
.min-w-0 { min-width: 0; }
[dir='rtl'] .order-chevron { transform: scaleX(-1); }
</style>
