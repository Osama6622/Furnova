<script setup>
import { onMounted } from 'vue';
import { useOrdersStore } from '@/stores/ordersStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatPrice, formatDate } from '@/utils/formatters';

const store = useOrdersStore();
onMounted(() => store.fetchMyOrders().catch(() => {}));
</script>

<template>
  <div>
    <h4 class="font-serif mb-3">My orders</h4>
    <LoadingSpinner v-if="store.loading" />
    <EmptyState v-else-if="!store.orders.length" icon="bi-box-seam" title="No orders yet" description="When you place an order it will appear here." action-label="Start shopping" action-to="/products" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Status</th><th>Payment</th><th class="text-end">Total</th><th></th></tr></thead>
        <tbody>
          <tr v-for="o in store.orders" :key="o.id">
            <td class="fw-medium">{{ o.orderNumber }}</td>
            <td>{{ formatDate(o.createdAt) }}</td>
            <td>{{ o.items.length }}</td>
            <td><OrderStatusBadge :status="o.status" /></td>
            <td><OrderStatusBadge :status="o.paymentStatus" /></td>
            <td class="text-end">{{ formatPrice(o.totalAmount) }}</td>
            <td class="text-end"><router-link :to="`/account/orders/${o.id}`" class="btn btn-sm btn-furnova-outline">Details</router-link></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
