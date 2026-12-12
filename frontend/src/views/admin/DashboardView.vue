<script setup>
import { ref, onMounted, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import { Bar } from 'vue-chartjs';
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';
import api from '@/services/api';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatBase, formatDate, resolveImageUrl, onImageError } from '@/utils/formatters';

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const { t, locale } = useI18n();
const stats = ref(null);
const monthly = ref([]);
const loading = ref(true);
const error = ref('');

const chartData = computed(() => ({
  labels: monthly.value.map((m) => m.label),
  datasets: [{ label: t('admin.revenueUsd'), data: monthly.value.map((m) => m.revenue), backgroundColor: '#b89b7a', borderRadius: 6 }],
}));
const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } };

const cards = computed(() => {
  const o = stats.value?.overview;
  if (!o) return [];
  return [
    { label: t('admin.totalRevenue'), value: formatBase(o.totalRevenue), icon: 'bi-cash-stack' },
    { label: t('admin.totalOrders'), value: o.totalOrders, icon: 'bi-receipt' },
    { label: t('admin.customers'), value: o.totalCustomers, icon: 'bi-people' },
    { label: t('admin.activeProducts'), value: o.totalProducts, icon: 'bi-box' },
    { label: t('admin.avgOrderValue'), value: formatBase(o.averageOrderValue), icon: 'bi-graph-up' },
    { label: t('admin.lowStock'), value: o.lowStockCount, icon: 'bi-exclamation-triangle' },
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
    <h1 class="mb-1">{{ t('admin.dashboard') }}</h1>
    <p class="small text-muted-warm mb-4">{{ t('admin.revenueBaseNote') }}</p>
    <LoadingSpinner v-if="loading" :label="t('common.loading')" />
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
        <div class="col-lg-8"><div class="furnova-card p-3"><h5 class="font-serif">{{ t('admin.revenueChart') }}</h5><div style="height: 280px"><Bar :data="chartData" :options="chartOptions" /></div></div></div>
        <div class="col-lg-4">
          <div class="furnova-card p-3 h-100">
            <h5 class="font-serif">{{ t('admin.ordersByStatus') }}</h5>
            <div v-for="s in stats.ordersByStatus" :key="s.status" class="d-flex justify-content-between align-items-center py-2 border-bottom"><OrderStatusBadge :status="s.status" /><strong>{{ s.count }}</strong></div>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-7">
          <div class="furnova-card p-3">
            <h5 class="font-serif">{{ t('admin.recentOrders') }}</h5>
            <div class="table-responsive"><table class="table mb-0"><thead><tr><th>{{ t('account.orderCol') }}</th><th>{{ t('admin.customerCol') }}</th><th>{{ t('account.dateCol') }}</th><th>{{ t('account.statusCol') }}</th><th class="text-end">{{ t('account.totalCol') }}</th></tr></thead><tbody>
              <tr v-for="o in stats.recentOrders" :key="o.id"><td>{{ o.orderNumber }}</td><td>{{ o.user.firstName }} {{ o.user.lastName }}</td><td>{{ formatDate(o.createdAt) }}</td><td><OrderStatusBadge :status="o.status" /></td><td class="text-end">{{ formatBase(o.totalAmount) }}<span v-if="o.currency && o.currency !== 'USD'" class="badge badge-soft ms-1">{{ o.currency }}</span></td></tr>
            </tbody></table></div>
          </div>
        </div>
        <div class="col-lg-5">
          <div class="furnova-card p-3">
            <h5 class="font-serif">{{ t('admin.bestSelling') }}</h5>
            <div v-for="p in stats.bestSellingProducts" :key="p.id" class="d-flex gap-3 align-items-center py-2 border-bottom">
              <img :src="resolveImageUrl(p.image)" :alt="localized(p, 'name')" class="rounded-2" style="width: 48px; height: 48px; object-fit: cover" @error="onImageError" />
              <div class="flex-grow-1 small"><div class="fw-medium">{{ localized(p, 'name') }}</div><span class="text-muted-warm">{{ locale === 'ar' && p.categoryAr ? p.categoryAr : p.category }}</span></div>
              <span class="badge badge-soft">{{ t('admin.soldCount', { count: p.soldCount }) }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
