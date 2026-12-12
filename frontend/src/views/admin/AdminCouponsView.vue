<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { formatBase, formatDate } from '@/utils/formatters';

const { t } = useI18n();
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
    const res = editingId.value
      ? await api.put(`/coupons/${editingId.value}`, payload)
      : await api.post('/coupons', payload);
    toast.success(res.data.message);
    showForm.value = false;
    await load();
  } catch (err) { toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage); }
}

async function remove(c) {
  if (!confirm(`${t('account.delete')} ${c.code}?`)) return;
  try {
    const res = await api.delete(`/coupons/${c.id}`);
    toast.success(res.data.message);
    await load();
  } catch (err) { toast.error(err.friendlyMessage); }
}

const isExpired = (c) => c.expiresAt && new Date(c.expiresAt) < new Date();
onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3"><h1 class="mb-0">{{ t('admin.coupons') }}</h1><button class="btn btn-furnova" @click="openNew"><i class="bi bi-plus-lg me-1"></i>{{ t('admin.newCoupon') }}</button></div>
    <LoadingSpinner v-if="loading" :label="t('common.loading')" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>{{ t('admin.codeCol') }}</th><th>{{ t('admin.discountCol') }}</th><th>{{ t('admin.minOrderCol') }}</th><th>{{ t('admin.usageCol') }}</th><th>{{ t('admin.expiresCol') }}</th><th>{{ t('account.statusCol') }}</th><th></th></tr></thead>
        <tbody>
          <tr v-for="c in coupons" :key="c.id">
            <td><strong>{{ c.code }}</strong><br /><small class="text-muted-warm">{{ c.description }}</small></td>
            <td>{{ c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : formatBase(c.discountValue) }}</td>
            <td>{{ c.minOrderAmount ? formatBase(c.minOrderAmount) : '—' }}</td>
            <td>{{ c.usedCount }}{{ c.usageLimit ? ` / ${c.usageLimit}` : '' }}</td>
            <td>{{ c.expiresAt ? formatDate(c.expiresAt) : t('admin.never') }}</td>
            <td><span class="badge rounded-pill" :class="!c.isActive || isExpired(c) ? 'bg-secondary-subtle' : 'bg-success-subtle text-success-emphasis'">{{ isExpired(c) ? t('admin.expired') : c.isActive ? t('admin.active') : t('admin.inactive') }}</span></td>
            <td class="text-end text-nowrap"><button class="btn btn-sm btn-furnova-outline me-1" @click="openEdit(c)">{{ t('account.edit') }}</button><button class="btn btn-sm btn-outline-danger" @click="remove(c)">{{ t('account.delete') }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <AppModal v-if="showForm" :title="editingId ? t('admin.editCoupon') : t('admin.newCoupon')" @close="showForm = false">
      <form id="couponForm" class="row g-3" @submit.prevent="save">
        <div class="col-6"><label class="form-label">{{ t('admin.codeCol') }}</label><input v-model="form.code" class="form-control text-uppercase" required /></div>
        <div class="col-6"><label class="form-label">{{ t('admin.type') }}</label><select v-model="form.discountType" class="form-select"><option value="PERCENTAGE">{{ t('admin.percentage') }}</option><option value="FIXED">{{ t('admin.fixedAmount') }}</option></select></div>
        <div class="col-12"><label class="form-label">{{ t('productDetail.description') }}</label><input v-model="form.description" class="form-control" /></div>
        <div class="col-6"><label class="form-label">{{ t('admin.value') }}</label><input v-model="form.discountValue" type="number" step="0.01" min="0.01" class="form-control" required /></div>
        <div class="col-6"><label class="form-label">{{ t('admin.minOrderCol') }} (USD)</label><input v-model="form.minOrderAmount" type="number" min="0" class="form-control" /></div>
        <div class="col-6"><label class="form-label">{{ t('admin.maxDiscount') }}</label><input v-model="form.maxDiscount" type="number" min="0" class="form-control" /></div>
        <div class="col-6"><label class="form-label">{{ t('admin.usageLimit') }}</label><input v-model="form.usageLimit" type="number" min="1" class="form-control" /></div>
        <div class="col-6"><label class="form-label">{{ t('admin.expiresCol') }}</label><input v-model="form.expiresAt" type="date" class="form-control" /></div>
        <div class="col-6 d-flex align-items-end"><div class="form-check"><input id="cact" v-model="form.isActive" type="checkbox" class="form-check-input" /><label for="cact" class="form-check-label">{{ t('admin.active') }}</label></div></div>
      </form>
      <template #footer><button class="btn btn-furnova-outline" @click="showForm = false">{{ t('account.cancel') }}</button><button class="btn btn-furnova" form="couponForm">{{ t('account.save') }}</button></template>
    </AppModal>
  </div>
</template>
