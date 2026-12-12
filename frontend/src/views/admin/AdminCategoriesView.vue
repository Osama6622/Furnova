<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import api from '@/services/api';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { resolveImageUrl, onImageError } from '@/utils/formatters';

const { t } = useI18n();
const store = useCategoriesStore();
const toast = useToastStore();
const loading = ref(true);
const showForm = ref(false);
const editingId = ref(null);
const form = reactive({ name: '', nameAr: '', description: '', descriptionAr: '', imageUrl: '', sortOrder: 0 });

async function load() {
  loading.value = true;
  try { await store.fetchCategories(true); } catch (err) { toast.error(err.friendlyMessage); } finally { loading.value = false; }
}

function openNew() {
  Object.assign(form, { name: '', nameAr: '', description: '', descriptionAr: '', imageUrl: '', sortOrder: store.categories.length + 1 });
  editingId.value = null;
  showForm.value = true;
}

function openEdit(c) {
  Object.assign(form, {
    name: c.name, nameAr: c.nameAr || '',
    description: c.description || '', descriptionAr: c.descriptionAr || '',
    imageUrl: c.imageUrl || '', sortOrder: c.sortOrder,
  });
  editingId.value = c.id;
  showForm.value = true;
}

async function save() {
  const payload = {
    name: form.name, nameAr: form.nameAr || null,
    description: form.description || null, descriptionAr: form.descriptionAr || null,
    imageUrl: form.imageUrl || null, sortOrder: Number(form.sortOrder),
  };
  try {
    const res = editingId.value
      ? await api.put(`/categories/${editingId.value}`, payload)
      : await api.post('/categories', payload);
    toast.success(res.data.message);
    showForm.value = false;
    await load();
  } catch (err) { toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage); }
}

async function remove(c) {
  if (!confirm(`${t('account.delete')} "${localized(c, 'name')}"?`)) return;
  try {
    const res = await api.delete(`/categories/${c.id}`);
    toast.success(res.data.message);
    await load();
  } catch (err) { toast.error(err.friendlyMessage); }
}

onMounted(load);
</script>

<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3"><h1 class="mb-0">{{ t('admin.categories') }}</h1><button class="btn btn-furnova" @click="openNew"><i class="bi bi-plus-lg me-1"></i>{{ t('admin.newCategory') }}</button></div>
    <LoadingSpinner v-if="loading" :label="t('common.loading')" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>{{ t('admin.categoryCol') }}</th><th>{{ t('admin.slugCol') }}</th><th>{{ t('admin.products') }}</th><th>{{ t('admin.orderNumCol') }}</th><th></th></tr></thead>
        <tbody>
          <tr v-for="c in store.categories" :key="c.id">
            <td><div class="d-flex align-items-center gap-2"><img :src="resolveImageUrl(c.imageUrl)" alt="" class="rounded-2" style="width: 44px; height: 44px; object-fit: cover" @error="onImageError" /><div><span class="fw-medium">{{ localized(c, 'name') }}</span><div v-if="c.nameAr" class="small text-muted-warm">{{ c.nameAr }}</div></div></div></td>
            <td class="text-muted-warm">{{ c.slug }}</td><td>{{ c.productCount }}</td><td>{{ c.sortOrder }}</td>
            <td class="text-end text-nowrap"><button class="btn btn-sm btn-furnova-outline me-1" @click="openEdit(c)">{{ t('account.edit') }}</button><button class="btn btn-sm btn-outline-danger" @click="remove(c)">{{ t('account.delete') }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <AppModal v-if="showForm" :title="editingId ? t('admin.editCategory') : t('admin.newCategory')" @close="showForm = false">
      <form id="catForm" class="row g-3" @submit.prevent="save">
        <div class="col-md-6"><label class="form-label">{{ t('admin.nameEn') }}</label><input v-model="form.name" class="form-control" required minlength="2" /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.nameAr') }}</label><input v-model="form.nameAr" dir="rtl" class="form-control" /></div>
        <div class="col-12"><label class="form-label">{{ t('admin.descEn') }}</label><textarea v-model="form.description" rows="2" class="form-control"></textarea></div>
        <div class="col-12"><label class="form-label">{{ t('admin.descAr') }}</label><textarea v-model="form.descriptionAr" dir="rtl" rows="2" class="form-control"></textarea></div>
        <div class="col-12"><label class="form-label">{{ t('admin.imageUrl') }}</label><input v-model="form.imageUrl" class="form-control" /></div>
        <div class="col-6"><label class="form-label">{{ t('admin.sortOrder') }}</label><input v-model="form.sortOrder" type="number" class="form-control" /></div>
      </form>
      <template #footer><button class="btn btn-furnova-outline" @click="showForm = false">{{ t('account.cancel') }}</button><button class="btn btn-furnova" form="catForm">{{ t('account.save') }}</button></template>
    </AppModal>
  </div>
</template>
