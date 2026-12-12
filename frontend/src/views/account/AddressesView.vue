<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const { t } = useI18n();
const toast = useToastStore();
const addresses = ref([]);
const loading = ref(true);
const editingId = ref(null);
const showForm = ref(false);
const blank = () => ({ label: 'Home', fullName: '', phone: '', street: '', apartment: '', city: '', state: '', postalCode: '', country: 'United States', isDefault: false });
const form = reactive(blank());

async function load() {
  loading.value = true;
  try {
    addresses.value = (await api.get('/users/addresses')).data.data.addresses;
  } catch (err) {
    toast.error(err.friendlyMessage);
  } finally {
    loading.value = false;
  }
}

function openNew() { Object.assign(form, blank()); editingId.value = null; showForm.value = true; }
function openEdit(a) { Object.assign(form, { ...blank(), ...a }); editingId.value = a.id; showForm.value = true; }

async function save() {
  const { id, userId, createdAt, updatedAt, ...payload } = form;
  payload.apartment = payload.apartment || null;
  try {
    const res = editingId.value
      ? await api.put(`/users/addresses/${editingId.value}`, payload)
      : await api.post('/users/addresses', payload);
    toast.success(res.data.message);
    showForm.value = false;
    await load();
  } catch (err) {
    toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage);
  }
}

async function remove(a) {
  if (!confirm(`${t('account.delete')} "${a.label}"?`)) return;
  try {
    const res = await api.delete(`/users/addresses/${a.id}`);
    toast.success(res.data.message);
    await load();
  } catch (err) { toast.error(err.friendlyMessage); }
}

onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h4 class="font-serif mb-0">{{ t('account.savedAddresses') }}</h4>
      <button class="btn btn-furnova btn-sm" @click="openNew"><i class="bi bi-plus-lg me-1"></i>{{ t('account.addAddress') }}</button>
    </div>

    <form v-if="showForm" class="furnova-card p-4 mb-4 row g-3" @submit.prevent="save">
      <div class="col-md-4"><label class="form-label">{{ t('account.label') }}</label><input v-model="form.label" class="form-control" required /></div>
      <div class="col-md-4"><label class="form-label">{{ t('checkout.fullName') }}</label><input v-model="form.fullName" class="form-control" required /></div>
      <div class="col-md-4"><label class="form-label">{{ t('checkout.phone') }}</label><input v-model="form.phone" class="form-control" required /></div>
      <div class="col-md-8"><label class="form-label">{{ t('checkout.street') }}</label><input v-model="form.street" class="form-control" required /></div>
      <div class="col-md-4"><label class="form-label">{{ t('account.apartment') }}</label><input v-model="form.apartment" class="form-control" /></div>
      <div class="col-md-4"><label class="form-label">{{ t('checkout.city') }}</label><input v-model="form.city" class="form-control" required /></div>
      <div class="col-md-3"><label class="form-label">{{ t('checkout.state') }}</label><input v-model="form.state" class="form-control" required /></div>
      <div class="col-md-3"><label class="form-label">{{ t('checkout.postalCode') }}</label><input v-model="form.postalCode" class="form-control" required /></div>
      <div class="col-md-2"><label class="form-label">{{ t('checkout.country') }}</label><input v-model="form.country" class="form-control" required /></div>
      <div class="col-12 form-check ms-2"><input id="def" v-model="form.isDefault" type="checkbox" class="form-check-input" /><label for="def" class="form-check-label">{{ t('account.setDefault') }}</label></div>
      <div class="col-12 d-flex gap-2"><button class="btn btn-furnova">{{ t('account.save') }}</button><button type="button" class="btn btn-furnova-outline" @click="showForm = false">{{ t('account.cancel') }}</button></div>
    </form>

    <LoadingSpinner v-if="loading" :label="t('common.loading')" />
    <EmptyState v-else-if="!addresses.length" icon="bi-geo-alt" :title="t('account.noAddresses')" :description="t('account.noAddressesDesc')" />
    <div v-else class="row g-3">
      <div v-for="a in addresses" :key="a.id" class="col-md-6">
        <div class="furnova-card p-3 h-100">
          <div class="d-flex justify-content-between"><strong>{{ a.label }}</strong><span v-if="a.isDefault" class="badge badge-soft">{{ t('account.defaultBadge') }}</span></div>
          <div class="small mt-2">{{ a.fullName }}<br />{{ a.street }}<span v-if="a.apartment">, {{ a.apartment }}</span><br />{{ a.city }}, {{ a.state }} {{ a.postalCode }}<br />{{ a.country }}<br />{{ a.phone }}</div>
          <div class="mt-3 d-flex gap-2"><button class="btn btn-sm btn-furnova-outline" @click="openEdit(a)">{{ t('account.edit') }}</button><button class="btn btn-sm btn-outline-danger" @click="remove(a)">{{ t('account.delete') }}</button></div>
        </div>
      </div>
    </div>
  </div>
</template>
