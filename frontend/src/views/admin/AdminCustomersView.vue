<script setup>
import { ref, onMounted, watch } from 'vue';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatPrice, formatDate } from '@/utils/formatters';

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

let t;
watch(search, () => { clearTimeout(t); t = setTimeout(load, 300); });
onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between gap-2 mb-3"><h1 class="mb-0">Customers</h1><input v-model="search" type="search" class="form-control" style="max-width: 280px" placeholder="Search customers" aria-label="Search customers" /></div>
    <LoadingSpinner v-if="loading" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>Customer</th><th>Joined</th><th>Orders</th><th>Total spent</th><th>Status</th><th></th></tr></thead>
        <tbody>
          <tr v-if="!customers.length"><td colspan="6" class="text-center text-muted-warm py-4">No customers found.</td></tr>
          <tr v-for="c in customers" :key="c.id">
            <td><div class="fw-medium">{{ c.firstName }} {{ c.lastName }}</div><small class="text-muted-warm">{{ c.email }}</small></td>
            <td>{{ formatDate(c.createdAt) }}</td><td>{{ c.orderCount }}</td><td>{{ formatPrice(c.totalSpent) }}</td>
            <td><span class="badge rounded-pill" :class="c.isActive ? 'bg-success-subtle text-success-emphasis' : 'bg-danger-subtle text-danger-emphasis'">{{ c.isActive ? 'Active' : 'Deactivated' }}</span></td>
            <td class="text-end text-nowrap"><button class="btn btn-sm btn-furnova-outline me-1" @click="view(c)">View</button><button class="btn btn-sm" :class="c.isActive ? 'btn-outline-danger' : 'btn-outline-success'" @click="toggle(c)">{{ c.isActive ? 'Deactivate' : 'Activate' }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal v-if="detail" :title="`${detail.firstName} ${detail.lastName}`" size="modal-lg" @close="detail = null">
      <div class="row g-3 small mb-3">
        <div class="col-md-6"><strong>Email:</strong> {{ detail.email }}<br /><strong>Phone:</strong> {{ detail.phone || '—' }}<br /><strong>Joined:</strong> {{ formatDate(detail.createdAt) }}<br /><strong>Status:</strong> {{ detail.isActive ? 'Active' : 'Deactivated' }}</div>
        <div class="col-md-6"><strong>Addresses</strong><div v-for="a in detail.addresses" :key="a.id">{{ a.street }}, {{ a.city }}, {{ a.state }}</div><span v-if="!detail.addresses.length" class="text-muted-warm">None saved</span></div>
      </div>
      <h6>Orders ({{ detail.orders.length }})</h6>
      <table class="table table-sm"><tbody>
        <tr v-if="!detail.orders.length"><td class="text-muted-warm">No orders yet.</td></tr>
        <tr v-for="o in detail.orders" :key="o.id"><td>{{ o.orderNumber }}</td><td>{{ formatDate(o.createdAt) }}</td><td><OrderStatusBadge :status="o.status" /></td><td class="text-end">{{ formatPrice(o.totalAmount) }}</td></tr>
      </tbody></table>
    </AppModal>
  </div>
</template>
