<script setup>
import { ref, onMounted, computed } from 'vue';
import { Bar } from 'vue-chartjs';
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';
import api from '@/services/api';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatPrice, formatDate, resolveImageUrl, onImageError } from '@/utils/formatters';

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const stats = ref(null);
const monthly = ref([]);
const loading = ref(true);
const error = ref('');

const chartData = computed(() => ({
  labels: monthly.value.map((m) => m.label),
  datasets: [{ label: 'Revenue (USD)', data: monthly.value.map((m) => m.revenue), backgroundColor: '#b89b7a', borderRadius: 6 }],
}));
const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } };

const cards = computed(() => {
  const o = stats.value?.overview;
  if (!o) return [];
  return [
    { label: 'Total revenue', value: formatPrice(o.totalRevenue), icon: 'bi-cash-stack' },
    { label: 'Total orders', value: o.totalOrders, icon: 'bi-receipt' },
    { label: 'Customers', value: o.totalCustomers, icon: 'bi-people' },
    { label: 'Active products', value: o.totalProducts, icon: 'bi-box' },
    { label: 'Avg. order value', value: formatPrice(o.averageOrderValue), icon: 'bi-graph-up' },
    { label: 'Low stock items', value: o.lowStockCount, icon: 'bi-exclamation-triangle' },
  ];
});

onMounted(async () => {
  try {
    const [d, r] = await Promise.all([api.get('/admin/dashboard'), api.get('/admin/revenue')]);
    stats.value = d.data.data;
    monthly.value = r.data.data.monthly;
  } catch (err) {
    error.value = err.friendlyMessage;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div>
    <h1 class="mb-4">Dashboard</h1>
    <LoadingSpinner v-if="loading" />
    <div v-else-if="error" class="alert alert-danger">{{ error }}</div>
    <template v-else>
      <div class="row g-3 mb-4">
        <div v-for="c in cards" :key="c.label" class="col-6 col-xl-2">
          <div class="furnova-card p-3 h-100">
            <i class="bi fs-4" :class="c.icon" style="color: var(--furnova-secondary-dark)"></i>
            <div class="fs-4 fw-semibold mt-1">{{ c.value }}</div>
            <small class="text-muted-warm">{{ c.label }}</small>
          </div>
        </div>
      </div>

      <div class="row g-4 mb-4">
        <div class="col-lg-8"><div class="furnova-card p-3"><h5 class="font-serif">Revenue — last 6 months</h5><div style="height: 280px"><Bar :data="chartData" :options="chartOptions" /></div></div></div>
        <div class="col-lg-4">
          <div class="furnova-card p-3 h-100">
            <h5 class="font-serif">Orders by status</h5>
            <div v-for="s in stats.ordersByStatus" :key="s.status" class="d-flex justify-content-between align-items-center py-2 border-bottom"><OrderStatusBadge :status="s.status" /><strong>{{ s.count }}</strong></div>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-7">
          <div class="furnova-card p-3">
            <h5 class="font-serif">Recent orders</h5>
            <div class="table-responsive"><table class="table mb-0"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th class="text-end">Total</th></tr></thead><tbody>
              <tr v-for="o in stats.recentOrders" :key="o.id"><td>{{ o.orderNumber }}</td><td>{{ o.user.firstName }} {{ o.user.lastName }}</td><td>{{ formatDate(o.createdAt) }}</td><td><OrderStatusBadge :status="o.status" /></td><td class="text-end">{{ formatPrice(o.totalAmount) }}</td></tr>
            </tbody></table></div>
          </div>
        </div>
        <div class="col-lg-5">
          <div class="furnova-card p-3">
            <h5 class="font-serif">Best-selling products</h5>
            <div v-for="p in stats.bestSellingProducts" :key="p.id" class="d-flex gap-3 align-items-center py-2 border-bottom">
              <img :src="resolveImageUrl(p.image)" :alt="p.name" class="rounded-2" style="width: 48px; height: 48px; object-fit: cover" @error="onImageError" />
              <div class="flex-grow-1 small"><div class="fw-medium">{{ p.name }}</div><span class="text-muted-warm">{{ p.category }}</span></div>
              <span class="badge badge-soft">{{ p.soldCount }} sold</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
