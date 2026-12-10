<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatPrice, formatDate } from '@/utils/formatters';

const toast = useToastStore();
const orders = ref([]);
const pagination = ref({ page: 1, totalPages: 1 });
const loading = ref(true);
const status = ref('');
const search = ref('');
const page = ref(1);
const selected = ref(null);
const edit = reactive({ status: '', paymentStatus: '', trackingNumber: '' });
const saving = ref(false);

const STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const PAYMENT = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get('/admin/orders', { params: { status: status.value, search: search.value, page: page.value } });
    orders.value = data.data.orders;
    pagination.value = data.data.pagination;
  } catch (err) { toast.error(err.friendlyMessage); } finally { loading.value = false; }
}

function open(o) {
  selected.value = o;
  Object.assign(edit, { status: o.status, paymentStatus: o.paymentStatus, trackingNumber: o.trackingNumber || '' });
}

async function save(overrides = {}) {
  saving.value = true;
  try {
    const payload = { status: edit.status, paymentStatus: edit.paymentStatus, trackingNumber: edit.trackingNumber || null, ...overrides };
    await api.put(`/admin/orders/${selected.value.id}`, payload);
    toast.success('Order updated.');
    selected.value = null;
    await load();
  } catch (err) { toast.error(err.friendlyMessage); } finally { saving.value = false; }
}

async function cancelOrder() {
  if (!confirm('Cancel this order and restore stock?')) return;
  await save({ status: 'CANCELLED' });
}

let t;
watch(search, () => { clearTimeout(t); t = setTimeout(() => { page.value = 1; load(); }, 300); });
watch([status], () => { page.value = 1; load(); });
watch(page, load);
onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between gap-2 mb-3">
      <h1 class="mb-0">Orders</h1>
      <div class="d-flex gap-2">
        <input v-model="search" type="search" class="form-control" placeholder="Order #, name, email" aria-label="Search orders" />
        <select v-model="status" class="form-select" style="width: auto" aria-label="Filter status"><option value="">All statuses</option><option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option></select>
      </div>
    </div>
    <LoadingSpinner v-if="loading" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th>Payment</th><th class="text-end">Total</th><th></th></tr></thead>
        <tbody>
          <tr v-if="!orders.length"><td colspan="7" class="text-center text-muted-warm py-4">No orders found.</td></tr>
          <tr v-for="o in orders" :key="o.id">
            <td class="fw-medium">{{ o.orderNumber }}</td><td>{{ o.user.firstName }} {{ o.user.lastName }}<br /><small class="text-muted-warm">{{ o.user.email }}</small></td>
            <td>{{ formatDate(o.createdAt) }}</td><td><OrderStatusBadge :status="o.status" /></td><td><OrderStatusBadge :status="o.paymentStatus" /></td>
            <td class="text-end">{{ formatPrice(o.totalAmount) }}</td><td class="text-end"><button class="btn btn-sm btn-furnova-outline" @click="open(o)">Manage</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <nav v-if="pagination.totalPages > 1" class="mt-3 d-flex justify-content-center gap-2 align-items-center">
      <button class="btn btn-sm btn-furnova-outline" :disabled="page <= 1" @click="page--">Previous</button><span class="small">Page {{ pagination.page }} of {{ pagination.totalPages }}</span><button class="btn btn-sm btn-furnova-outline" :disabled="page >= pagination.totalPages" @click="page++">Next</button>
    </nav>

    <AppModal v-if="selected" :title="`Order ${selected.orderNumber}`" size="modal-lg" @close="selected = null">
      <div class="row g-3">
        <div class="col-md-6 small"><strong>Ship to</strong><br />{{ selected.shippingName }}<br />{{ selected.shippingStreet }}<br />{{ selected.shippingCity }}, {{ selected.shippingState }} {{ selected.shippingPostalCode }}<br />{{ selected.shippingPhone }}</div>
        <div class="col-md-6 small"><strong>Payment:</strong> {{ selected.paymentMethod }}<br /><strong>Shipping:</strong> {{ selected.shippingMethod }}<br /><strong>Coupon:</strong> {{ selected.couponCode || '—' }}<br /><strong>Total:</strong> {{ formatPrice(selected.totalAmount) }}</div>
        <div class="col-12"><table class="table table-sm mb-0"><tbody><tr v-for="i in selected.items" :key="i.id"><td>{{ i.productName }}</td><td>×{{ i.quantity }}</td><td class="text-end">{{ formatPrice(i.lineTotal) }}</td></tr></tbody></table></div>
        <div class="col-md-4"><label class="form-label">Order status</label><select v-model="edit.status" class="form-select"><option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option></select></div>
        <div class="col-md-4"><label class="form-label">Payment status</label><select v-model="edit.paymentStatus" class="form-select"><option v-for="s in PAYMENT" :key="s" :value="s">{{ s }}</option></select></div>
        <div class="col-md-4"><label class="form-label">Tracking number</label><input v-model="edit.trackingNumber" class="form-control" /></div>
      </div>
      <template #footer>
        <button v-if="selected.status !== 'CANCELLED'" class="btn btn-outline-danger me-auto" @click="cancelOrder">Cancel order</button>
        <button class="btn btn-furnova-outline" @click="selected = null">Close</button>
        <button class="btn btn-furnova" :disabled="saving" @click="save()">{{ saving ? 'Saving…' : 'Save changes' }}</button>
      </template>
    </AppModal>
  </div>
</template>
