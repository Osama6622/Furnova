<script setup>
import { ref, onMounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatOrderPrice, formatBase, formatDate } from '@/utils/formatters';

const { t } = useI18n();
const toast = useToastStore();
const customers = ref([]);
const loading = ref(true);
const search = ref('');
const detail = ref(null);

async function load() {
  loading.value = true;
  try { customers.value = (await api.get('/admin/customers', { params: { search: search.value } })).data.data.customers; }
  catch (err) { toast.error(err.friendlyMessage); } finally { loading.value = false; }
}

async function view(c) {
  try { detail.value = (await api.get(`/admin/customers/${c.id}`)).data.data.customer; } catch (err) { toast.error(err.friendlyMessage); }
}

async function toggle(c) {
  try {
    const { data } = await api.patch(`/admin/customers/${c.id}/toggle-status`);
    toast.success(data.message);
    c.isActive = data.data.customer.isActive;
    if (detail.value?.id === c.id) detail.value.isActive = c.isActive;
  } catch (err) { toast.error(err.friendlyMessage); }
}

let timer;
watch(search, () => { clearTimeout(timer); timer = setTimeout(load, 300); });
onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between gap-2 mb-3"><h1 class="mb-0">{{ t('admin.customers') }}</h1><input v-model="search" type="search" class="form-control" style="max-width: 280px" :placeholder="t('admin.searchCustomers')" :aria-label="t('admin.searchCustomers')" /></div>
    <LoadingSpinner v-if="loading" :label="t('common.loading')" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>{{ t('admin.customerCol') }}</th><th>{{ t('admin.joinedCol') }}</th><th>{{ t('admin.orders') }}</th><th>{{ t('admin.totalSpentCol') }}</th><th>{{ t('account.statusCol') }}</th><th></th></tr></thead>
        <tbody>
          <tr v-if="!customers.length"><td colspan="6" class="text-center text-muted-warm py-4">—</td></tr>
          <tr v-for="c in customers" :key="c.id">
            <td><div class="fw-medium">{{ c.firstName }} {{ c.lastName }}</div><small class="text-muted-warm">{{ c.email }}</small></td>
            <td>{{ formatDate(c.createdAt) }}</td><td>{{ c.orderCount }}</td><td>{{ formatBase(c.totalSpent) }}</td>
            <td><span class="badge rounded-pill" :class="c.isActive ? 'bg-success-subtle text-success-emphasis' : 'bg-danger-subtle text-danger-emphasis'">{{ c.isActive ? t('admin.active') : t('admin.deactivated') }}</span></td>
            <td class="text-end text-nowrap"><button class="btn btn-sm btn-furnova-outline me-1" @click="view(c)">{{ t('admin.view') }}</button><button class="btn btn-sm" :class="c.isActive ? 'btn-outline-danger' : 'btn-outline-success'" @click="toggle(c)">{{ c.isActive ? t('admin.deactivate') : t('admin.activate') }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal v-if="detail" :title="`${detail.firstName} ${detail.lastName}`" size="modal-lg" @close="detail = null">
      <div class="row g-3 small mb-3">
        <div class="col-md-6"><strong>{{ t('auth.email') }}:</strong> {{ detail.email }}<br /><strong>{{ t('checkout.phone') }}:</strong> {{ detail.phone || '—' }}<br /><strong>{{ t('admin.joinedCol') }}:</strong> {{ formatDate(detail.createdAt) }}<br /><strong>{{ t('account.statusCol') }}:</strong> {{ detail.isActive ? t('admin.active') : t('admin.deactivated') }}</div>
        <div class="col-md-6"><strong>{{ t('account.addresses') }}</strong><div v-for="a in detail.addresses" :key="a.id">{{ a.street }}, {{ a.city }}, {{ a.state }}</div><span v-if="!detail.addresses.length" class="text-muted-warm">{{ t('admin.noneSaved') }}</span></div>
      </div>
      <h6>{{ t('admin.orders') }} ({{ detail.orders.length }})</h6>
      <table class="table table-sm"><tbody>
        <tr v-if="!detail.orders.length"><td class="text-muted-warm">{{ t('account.noOrders') }}</td></tr>
        <tr v-for="o in detail.orders" :key="o.id"><td>{{ o.orderNumber }}</td><td>{{ formatDate(o.createdAt) }}</td><td><OrderStatusBadge :status="o.status" /></td><td class="text-end">{{ formatOrderPrice(o.totalAmount, o) }}</td></tr>
      </tbody></table>
    </AppModal>
  </div>
</template>
