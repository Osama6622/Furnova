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
    <div v-else class="furnova-card p-2 table-responsive">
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
  </div>
</template>
