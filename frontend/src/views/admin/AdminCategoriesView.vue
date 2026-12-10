<script setup>
import { ref, reactive, onMounted } from 'vue';
import api from '@/services/api';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { resolveImageUrl, onImageError } from '@/utils/formatters';

const store = useCategoriesStore();
const toast = useToastStore();
const loading = ref(true);
const showForm = ref(false);
const editingId = ref(null);
const form = reactive({ name: '', description: '', imageUrl: '', sortOrder: 0 });

async function load() {
  loading.value = true;
  try { await store.fetchCategories(true); } catch (err) { toast.error(err.friendlyMessage); } finally { loading.value = false; }
}

function openNew() { Object.assign(form, { name: '', description: '', imageUrl: '', sortOrder: store.categories.length + 1 }); editingId.value = null; showForm.value = true; }
function openEdit(c) { Object.assign(form, { name: c.name, description: c.description || '', imageUrl: c.imageUrl || '', sortOrder: c.sortOrder }); editingId.value = c.id; showForm.value = true; }

async function save() {
  const payload = { name: form.name, description: form.description || null, imageUrl: form.imageUrl || null, sortOrder: Number(form.sortOrder) };
  try {
    if (editingId.value) await api.put(`/categories/${editingId.value}`, payload);
    else await api.post('/categories', payload);
    toast.success('Category saved.');
    showForm.value = false;
    await load();
  } catch (err) { toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage); }
}

async function remove(c) {
  if (!confirm(`Delete category "${c.name}"?`)) return;
  try { await api.delete(`/categories/${c.id}`); toast.success('Category deleted.'); await load(); } catch (err) { toast.error(err.friendlyMessage); }
}

onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3"><h1 class="mb-0">Categories</h1><button class="btn btn-furnova" @click="openNew"><i class="bi bi-plus-lg me-1"></i>New category</button></div>
    <LoadingSpinner v-if="loading" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>Category</th><th>Slug</th><th>Products</th><th>Order</th><th></th></tr></thead>
        <tbody>
          <tr v-for="c in store.categories" :key="c.id">
            <td><div class="d-flex align-items-center gap-2"><img :src="resolveImageUrl(c.imageUrl)" alt="" class="rounded-2" style="width: 44px; height: 44px; object-fit: cover" @error="onImageError" /><span class="fw-medium">{{ c.name }}</span></div></td>
            <td class="text-muted-warm">{{ c.slug }}</td><td>{{ c.productCount }}</td><td>{{ c.sortOrder }}</td>
            <td class="text-end text-nowrap"><button class="btn btn-sm btn-furnova-outline me-1" @click="openEdit(c)">Edit</button><button class="btn btn-sm btn-outline-danger" @click="remove(c)">Delete</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <AppModal v-if="showForm" :title="editingId ? 'Edit category' : 'New category'" @close="showForm = false">
      <form id="catForm" class="row g-3" @submit.prevent="save">
        <div class="col-12"><label class="form-label">Name</label><input v-model="form.name" class="form-control" required minlength="2" /></div>
        <div class="col-12"><label class="form-label">Description</label><textarea v-model="form.description" rows="2" class="form-control"></textarea></div>
        <div class="col-12"><label class="form-label">Image URL</label><input v-model="form.imageUrl" class="form-control" /></div>
        <div class="col-6"><label class="form-label">Sort order</label><input v-model="form.sortOrder" type="number" class="form-control" /></div>
      </form>
      <template #footer><button class="btn btn-furnova-outline" @click="showForm = false">Cancel</button><button class="btn btn-furnova" form="catForm">Save</button></template>
    </AppModal>
  </div>
</template>
