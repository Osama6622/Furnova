<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import { formatOrderPrice, formatBase, formatDate } from '@/utils/formatters';

const { t } = useI18n();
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
    const res = await api.put(`/admin/orders/${selected.value.id}`, payload);
    toast.success(res.data.message);
    selected.value = null;
    await load();
  } catch (err) { toast.error(err.friendlyMessage); } finally { saving.value = false; }
}

async function cancelOrder() {
  if (!confirm(t('account.confirmCancel'))) return;
  await save({ status: 'CANCELLED' });
}

let timer;
watch(search, () => { clearTimeout(timer); timer = setTimeout(() => { page.value = 1; load(); }, 300); });
watch([status], () => { page.value = 1; load(); });
watch(page, load);
onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between gap-2 mb-3">
      <h1 class="mb-0">{{ t('admin.orders') }}</h1>
      <div class="d-flex gap-2">
        <input v-model="search" type="search" class="form-control" :placeholder="t('admin.searchOrders')" :aria-label="t('admin.searchOrders')" />
        <select v-model="status" class="form-select" style="width: auto" aria-label="Filter status">
          <option value="">{{ t('admin.allStatuses') }}</option>
          <option v-for="s in STATUSES" :key="s" :value="s">{{ t(`status.${s}`) }}</option>
        </select>
      </div>
    </div>
    <LoadingSpinner v-if="loading" :label="t('common.loading')" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>{{ t('account.orderCol') }}</th><th>{{ t('admin.customerCol') }}</th><th>{{ t('account.dateCol') }}</th><th>{{ t('account.statusCol') }}</th><th>{{ t('account.paymentCol') }}</th><th class="text-end">{{ t('account.totalCol') }}</th><th></th></tr></thead>
        <tbody>
          <tr v-if="!orders.length"><td colspan="7" class="text-center text-muted-warm py-4">{{ t('account.noOrders') }}</td></tr>
          <tr v-for="o in orders" :key="o.id">
            <td class="fw-medium">{{ o.orderNumber }}</td><td>{{ o.user.firstName }} {{ o.user.lastName }}<br /><small class="text-muted-warm">{{ o.user.email }}</small></td>
            <td>{{ formatDate(o.createdAt) }}</td><td><OrderStatusBadge :status="o.status" /></td><td><OrderStatusBadge :status="o.paymentStatus" /></td>
            <td class="text-end">{{ formatOrderPrice(o.totalAmount, o) }}<div v-if="o.currency && o.currency !== 'USD'" class="small text-muted-warm">{{ formatBase(o.totalAmount) }}</div></td><td class="text-end"><button class="btn btn-sm btn-furnova-outline" @click="open(o)">{{ t('admin.manage') }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <nav v-if="pagination.totalPages > 1" class="mt-3 d-flex justify-content-center gap-2 align-items-center">
      <button class="btn btn-sm btn-furnova-outline" :disabled="page <= 1" @click="page--">{{ t('products.previous') }}</button>
      <span class="small">{{ t('admin.pageOf', { page: pagination.page, total: pagination.totalPages }) }}</span>
      <button class="btn btn-sm btn-furnova-outline" :disabled="page >= pagination.totalPages" @click="page++">{{ t('products.next') }}</button>
    </nav>

    <AppModal v-if="selected" :title="`${t('account.orderCol')} ${selected.orderNumber}`" size="modal-lg" @close="selected = null">
      <div class="row g-3">
        <div class="col-md-6 small"><strong>{{ t('checkout.shipTo') }}</strong><br />{{ selected.shippingName }}<br />{{ selected.shippingStreet }}<br />{{ selected.shippingCity }}, {{ selected.shippingState }} {{ selected.shippingPostalCode }}<br />{{ selected.shippingPhone }}</div>
        <div class="col-md-6 small"><strong>{{ t('checkout.payment') }}:</strong> {{ selected.paymentMethod }}<br /><strong>{{ t('cart.shipping') }}:</strong> {{ selected.shippingMethod }}<br /><strong>{{ t('admin.coupons') }}:</strong> {{ selected.couponCode || '—' }}<br /><strong>{{ t('cart.total') }}:</strong> {{ formatOrderPrice(selected.totalAmount, selected) }} <span v-if="selected.currency !== 'USD'" class="text-muted-warm">({{ formatBase(selected.totalAmount) }} · 1 USD = {{ Number(selected.exchangeRate) }} {{ selected.currency }})</span></div>
        <div class="col-12"><table class="table table-sm mb-0"><tbody><tr v-for="i in selected.items" :key="i.id"><td>{{ i.productName }}</td><td>×{{ i.quantity }}</td><td class="text-end">{{ formatOrderPrice(i.lineTotal, selected) }}</td></tr></tbody></table></div>
        <div class="col-md-4"><label class="form-label">{{ t('admin.orderStatus') }}</label><select v-model="edit.status" class="form-select"><option v-for="s in STATUSES" :key="s" :value="s">{{ t(`status.${s}`) }}</option></select></div>
        <div class="col-md-4"><label class="form-label">{{ t('admin.paymentStatus') }}</label><select v-model="edit.paymentStatus" class="form-select"><option v-for="s in PAYMENT" :key="s" :value="s">{{ t(`status.${s}`) }}</option></select></div>
        <div class="col-md-4"><label class="form-label">{{ t('account.trackingNumber') }}</label><input v-model="edit.trackingNumber" class="form-control" /></div>
      </div>
      <template #footer>
        <button v-if="selected.status !== 'CANCELLED'" class="btn btn-outline-danger me-auto" @click="cancelOrder">{{ t('account.cancelOrder') }}</button>
        <button class="btn btn-furnova-outline" @click="selected = null">{{ t('admin.close') }}</button>
        <button class="btn btn-furnova" :disabled="saving" @click="save()">{{ saving ? t('auth.saving') : t('account.saveChanges') }}</button>
      </template>
    </AppModal>
  </div>
</template>
