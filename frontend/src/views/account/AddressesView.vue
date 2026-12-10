<script setup>
import { ref, reactive, onMounted } from 'vue';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import EmptyState from '@/components/common/EmptyState.vue';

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
    if (editingId.value) await api.put(`/users/addresses/${editingId.value}`, payload);
    else await api.post('/users/addresses', payload);
    toast.success('Address saved.');
    showForm.value = false;
    await load();
  } catch (err) {
    toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage);
  }
}

async function remove(a) {
  if (!confirm(`Delete address "${a.label}"?`)) return;
  try { await api.delete(`/users/addresses/${a.id}`); toast.success('Address removed.'); await load(); } catch (err) { toast.error(err.friendlyMessage); }
}

onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h4 class="font-serif mb-0">Saved addresses</h4>
      <button class="btn btn-furnova btn-sm" @click="openNew"><i class="bi bi-plus-lg me-1"></i>Add address</button>
    </div>

    <form v-if="showForm" class="furnova-card p-4 mb-4 row g-3" @submit.prevent="save">
      <div class="col-md-4"><label class="form-label">Label</label><input v-model="form.label" class="form-control" required /></div>
      <div class="col-md-4"><label class="form-label">Full name</label><input v-model="form.fullName" class="form-control" required /></div>
      <div class="col-md-4"><label class="form-label">Phone</label><input v-model="form.phone" class="form-control" required /></div>
      <div class="col-md-8"><label class="form-label">Street</label><input v-model="form.street" class="form-control" required /></div>
      <div class="col-md-4"><label class="form-label">Apt / Suite</label><input v-model="form.apartment" class="form-control" /></div>
      <div class="col-md-4"><label class="form-label">City</label><input v-model="form.city" class="form-control" required /></div>
      <div class="col-md-3"><label class="form-label">State</label><input v-model="form.state" class="form-control" required /></div>
      <div class="col-md-3"><label class="form-label">Postal code</label><input v-model="form.postalCode" class="form-control" required /></div>
      <div class="col-md-2"><label class="form-label">Country</label><input v-model="form.country" class="form-control" required /></div>
      <div class="col-12 form-check ms-2"><input id="def" v-model="form.isDefault" type="checkbox" class="form-check-input" /><label for="def" class="form-check-label">Set as default</label></div>
      <div class="col-12 d-flex gap-2"><button class="btn btn-furnova">Save</button><button type="button" class="btn btn-furnova-outline" @click="showForm = false">Cancel</button></div>
    </form>

    <LoadingSpinner v-if="loading" />
    <EmptyState v-else-if="!addresses.length" icon="bi-geo-alt" title="No saved addresses" description="Add an address for faster checkout." />
    <div v-else class="row g-3">
      <div v-for="a in addresses" :key="a.id" class="col-md-6">
        <div class="furnova-card p-3 h-100">
          <div class="d-flex justify-content-between"><strong>{{ a.label }}</strong><span v-if="a.isDefault" class="badge badge-soft">Default</span></div>
          <div class="small mt-2">{{ a.fullName }}<br />{{ a.street }}<span v-if="a.apartment">, {{ a.apartment }}</span><br />{{ a.city }}, {{ a.state }} {{ a.postalCode }}<br />{{ a.country }}<br />{{ a.phone }}</div>
          <div class="mt-3 d-flex gap-2"><button class="btn btn-sm btn-furnova-outline" @click="openEdit(a)">Edit</button><button class="btn btn-sm btn-outline-danger" @click="remove(a)">Delete</button></div>
        </div>
      </div>
    </div>
  </div>
</template>
