<script setup>
import { ref, reactive, onMounted } from 'vue';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { formatPrice, formatDate } from '@/utils/formatters';

const toast = useToastStore();
const coupons = ref([]);
const loading = ref(true);
const showForm = ref(false);
const editingId = ref(null);
const blank = () => ({ code: '', description: '', discountType: 'PERCENTAGE', discountValue: 10, minOrderAmount: '', maxDiscount: '', usageLimit: '', expiresAt: '', isActive: true });
const form = reactive(blank());

async function load() {
  loading.value = true;
  try { coupons.value = (await api.get('/coupons')).data.data.coupons; } catch (err) { toast.error(err.friendlyMessage); } finally { loading.value = false; }
}

function openNew() { Object.assign(form, blank()); editingId.value = null; showForm.value = true; }
function openEdit(c) {
  Object.assign(form, { ...blank(), ...c, minOrderAmount: c.minOrderAmount ?? '', maxDiscount: c.maxDiscount ?? '', usageLimit: c.usageLimit ?? '', expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '' });
  editingId.value = c.id;
  showForm.value = true;
}

async function save() {
  const payload = {
    code: form.code, description: form.description || null, discountType: form.discountType, discountValue: Number(form.discountValue),
    minOrderAmount: form.minOrderAmount, maxDiscount: form.maxDiscount, usageLimit: form.usageLimit, expiresAt: form.expiresAt, isActive: form.isActive,
  };
  try {
    if (editingId.value) await api.put(`/coupons/${editingId.value}`, payload);
    else await api.post('/coupons', payload);
    toast.success('Coupon saved.');
    showForm.value = false;
    await load();
  } catch (err) { toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage); }
}

async function remove(c) {
  if (!confirm(`Delete coupon ${c.code}?`)) return;
  try { await api.delete(`/coupons/${c.id}`); toast.success('Coupon deleted.'); await load(); } catch (err) { toast.error(err.friendlyMessage); }
}

const isExpired = (c) => c.expiresAt && new Date(c.expiresAt) < new Date();
onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3"><h1 class="mb-0">Coupons</h1><button class="btn btn-furnova" @click="openNew"><i class="bi bi-plus-lg me-1"></i>New coupon</button></div>
    <LoadingSpinner v-if="loading" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Usage</th><th>Expires</th><th>Status</th><th></th></tr></thead>
        <tbody>
          <tr v-for="c in coupons" :key="c.id">
            <td><strong>{{ c.code }}</strong><br /><small class="text-muted-warm">{{ c.description }}</small></td>
            <td>{{ c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : formatPrice(c.discountValue) }}</td>
            <td>{{ c.minOrderAmount ? formatPrice(c.minOrderAmount) : '—' }}</td>
            <td>{{ c.usedCount }}{{ c.usageLimit ? ` / ${c.usageLimit}` : '' }}</td>
            <td>{{ c.expiresAt ? formatDate(c.expiresAt) : 'Never' }}</td>
            <td><span class="badge rounded-pill" :class="!c.isActive || isExpired(c) ? 'bg-secondary-subtle' : 'bg-success-subtle text-success-emphasis'">{{ isExpired(c) ? 'Expired' : c.isActive ? 'Active' : 'Inactive' }}</span></td>
            <td class="text-end text-nowrap"><button class="btn btn-sm btn-furnova-outline me-1" @click="openEdit(c)">Edit</button><button class="btn btn-sm btn-outline-danger" @click="remove(c)">Delete</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <AppModal v-if="showForm" :title="editingId ? 'Edit coupon' : 'New coupon'" @close="showForm = false">
      <form id="couponForm" class="row g-3" @submit.prevent="save">
        <div class="col-6"><label class="form-label">Code</label><input v-model="form.code" class="form-control text-uppercase" required /></div>
        <div class="col-6"><label class="form-label">Type</label><select v-model="form.discountType" class="form-select"><option value="PERCENTAGE">Percentage (%)</option><option value="FIXED">Fixed amount ($)</option></select></div>
        <div class="col-12"><label class="form-label">Description</label><input v-model="form.description" class="form-control" /></div>
        <div class="col-6"><label class="form-label">Value</label><input v-model="form.discountValue" type="number" step="0.01" min="0.01" class="form-control" required /></div>
        <div class="col-6"><label class="form-label">Min order ($)</label><input v-model="form.minOrderAmount" type="number" min="0" class="form-control" /></div>
        <div class="col-6"><label class="form-label">Max discount ($)</label><input v-model="form.maxDiscount" type="number" min="0" class="form-control" /></div>
        <div class="col-6"><label class="form-label">Usage limit</label><input v-model="form.usageLimit" type="number" min="1" class="form-control" /></div>
        <div class="col-6"><label class="form-label">Expires</label><input v-model="form.expiresAt" type="date" class="form-control" /></div>
        <div class="col-6 d-flex align-items-end"><div class="form-check"><input id="cact" v-model="form.isActive" type="checkbox" class="form-check-input" /><label for="cact" class="form-check-label">Active</label></div></div>
      </form>
      <template #footer><button class="btn btn-furnova-outline" @click="showForm = false">Cancel</button><button class="btn btn-furnova" form="couponForm">Save</button></template>
    </AppModal>
  </div>
</template>
