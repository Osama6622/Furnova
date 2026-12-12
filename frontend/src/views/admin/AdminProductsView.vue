<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import api from '@/services/api';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { formatBase, resolveImageUrl, onImageError } from '@/utils/formatters';

const { t } = useI18n();
const catStore = useCategoriesStore();
const toast = useToastStore();

const products = ref([]);
const pagination = ref({ page: 1, totalPages: 1, total: 0 });
const loading = ref(true);
const search = ref('');
const page = ref(1);
const showForm = ref(false);
const editingId = ref(null);
const saving = ref(false);
const uploading = ref(false);

const blank = () => ({
  name: '', nameAr: '', sku: '', description: '', descriptionAr: '', shortDesc: '', shortDescAr: '',
  price: '', discountPrice: '', stock: 0,
  categoryId: '', brandId: '', isFeatured: false, isBestSeller: false, isNewArrival: false, isActive: true,
  colors: '', sizes: '', material: '', dimensions: '', weight: '', warranty: '', images: [],
});
const form = reactive(blank());

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get('/products', { params: { includeInactive: 'true', search: search.value, page: page.value, limit: 10 } });
    products.value = data.data.products;
    pagination.value = data.data.pagination;
  } catch (err) {
    toast.error(err.friendlyMessage);
  } finally {
    loading.value = false;
  }
}

function openNew() {
  Object.assign(form, blank(), { categoryId: catStore.categories[0]?.id || '', brandId: catStore.brands[0]?.id || '' });
  editingId.value = null;
  showForm.value = true;
}

function openEdit(p) {
  Object.assign(form, blank(), {
    ...p,
    nameAr: p.nameAr || '',
    shortDesc: p.shortDesc || '',
    shortDescAr: p.shortDescAr || '',
    descriptionAr: p.descriptionAr || '',
    discountPrice: p.discountPrice ?? '',
    colors: (p.colors || []).join(', '),
    sizes: (p.sizes || []).join(', '),
    images: (p.images || []).map((i) => ({ url: i.url })),
  });
  editingId.value = p.id;
  showForm.value = true;
}

const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

async function save() {
  saving.value = true;
  const payload = {
    name: form.name, nameAr: form.nameAr || null, sku: form.sku,
    description: form.description, descriptionAr: form.descriptionAr || null,
    shortDesc: form.shortDesc || null, shortDescAr: form.shortDescAr || null,
    price: Number(form.price), discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
    stock: Number(form.stock), categoryId: form.categoryId, brandId: form.brandId,
    isFeatured: form.isFeatured, isBestSeller: form.isBestSeller, isNewArrival: form.isNewArrival, isActive: form.isActive,
    colors: list(form.colors), sizes: list(form.sizes),
    material: form.material || null, dimensions: form.dimensions || null, weight: form.weight || null, warranty: form.warranty || null,
    images: form.images.map((i, idx) => ({ url: i.url, isPrimary: idx === 0 })),
  };
  try {
    const res = editingId.value
      ? await api.put(`/products/${editingId.value}`, payload)
      : await api.post('/products', payload);
    toast.success(res.data.message);
    showForm.value = false;
    await load();
  } catch (err) {
    toast.error(err.response?.data?.details?.[0] ? `${err.response.data.details[0].field}: ${err.response.data.details[0].message}` : err.friendlyMessage);
  } finally {
    saving.value = false;
  }
}

async function remove(p) {
  if (!confirm(`${t('account.delete')} "${localized(p, 'name')}"?`)) return;
  try {
    const { data } = await api.delete(`/products/${p.id}`);
    toast.success(data.message);
    await load();
  } catch (err) {
    toast.error(err.friendlyMessage);
  }
}

async function onFiles(e) {
  const files = [...e.target.files];
  if (!files.length) return;
  uploading.value = true;
  try {
    // One file per request keeps each body under hosting limits (Vercel: 4.5 MB).
    for (const f of files) {
      const fd = new FormData();
      fd.append('images', f);
      const { data } = await api.post('/products/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      data.data.urls.forEach((url) => form.images.push({ url }));
    }
    toast.success(t('admin.imagesUploaded', { count: files.length }));
  } catch (err) {
    toast.error(err.friendlyMessage);
  } finally {
    uploading.value = false;
    e.target.value = '';
  }
}

const imageUrlInput = ref('');
function addImageUrl() {
  if (imageUrlInput.value.trim()) form.images.push({ url: imageUrlInput.value.trim() });
  imageUrlInput.value = '';
}

let timer;
watch(search, () => { clearTimeout(timer); timer = setTimeout(() => { page.value = 1; load(); }, 300); });
watch(page, load);

onMounted(() => {
  catStore.fetchCategories(true);
  catStore.fetchBrands(true);
  load();
});
</script>

<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <h1 class="mb-0">{{ t('admin.products') }}</h1>
      <div class="d-flex gap-2">
        <input v-model="search" type="search" class="form-control" :placeholder="t('products.searchPlaceholder')" :aria-label="t('products.search')" />
        <button class="btn btn-furnova text-nowrap" @click="openNew"><i class="bi bi-plus-lg me-1"></i>{{ t('admin.newProduct') }}</button>
      </div>
    </div>
    <LoadingSpinner v-if="loading" :label="t('common.loading')" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>{{ t('admin.productCol') }}</th><th>{{ t('admin.categoryCol') }}</th><th>{{ t('admin.priceCol') }}</th><th>{{ t('admin.stockCol') }}</th><th>{{ t('account.statusCol') }}</th><th></th></tr></thead>
        <tbody>
          <tr v-if="!products.length"><td colspan="6" class="text-center text-muted-warm py-4">{{ t('products.emptyTitle') }}</td></tr>
          <tr v-for="p in products" :key="p.id">
            <td><div class="d-flex align-items-center gap-2"><img :src="resolveImageUrl(p.images?.[0]?.url)" alt="" class="rounded-2" style="width: 44px; height: 44px; object-fit: cover" @error="onImageError" /><div><div class="fw-medium">{{ localized(p, 'name') }}</div><small class="text-muted-warm">{{ p.sku }}</small></div></div></td>
            <td>{{ localized(p.category, 'name') }}</td>
            <td>{{ formatBase(p.discountPrice || p.price) }}<small v-if="p.discountPrice" class="text-muted-warm text-decoration-line-through ms-1">{{ formatBase(p.price) }}</small></td>
            <td><span :class="p.stock <= 5 ? 'text-danger fw-medium' : ''">{{ p.stock }}</span></td>
            <td><span class="badge rounded-pill" :class="p.isActive ? 'bg-success-subtle text-success-emphasis' : 'bg-secondary-subtle'">{{ p.isActive ? t('admin.active') : t('admin.hidden') }}</span></td>
            <td class="text-end text-nowrap"><button class="btn btn-sm btn-furnova-outline me-1" @click="openEdit(p)">{{ t('account.edit') }}</button><button class="btn btn-sm btn-outline-danger" @click="remove(p)">{{ t('account.delete') }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <nav v-if="pagination.totalPages > 1" class="mt-3 d-flex justify-content-center gap-2 align-items-center">
      <button class="btn btn-sm btn-furnova-outline" :disabled="page <= 1" @click="page--">{{ t('products.previous') }}</button>
      <span class="small">{{ t('admin.pageOf', { page: pagination.page, total: pagination.totalPages }) }}</span>
      <button class="btn btn-sm btn-furnova-outline" :disabled="page >= pagination.totalPages" @click="page++">{{ t('products.next') }}</button>
    </nav>

    <AppModal v-if="showForm" :title="editingId ? t('admin.editProduct') : t('admin.newProduct')" size="modal-lg" @close="showForm = false">
      <form id="productForm" class="row g-3" @submit.prevent="save">
        <div class="col-md-6"><label class="form-label">{{ t('admin.nameEn') }}</label><input v-model="form.name" class="form-control" required /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.nameAr') }}</label><input v-model="form.nameAr" dir="rtl" class="form-control" /></div>
        <div class="col-md-4"><label class="form-label">{{ t('admin.sku') }}</label><input v-model="form.sku" class="form-control" required /></div>
        <div class="col-md-4"><label class="form-label">{{ t('products.category') }}</label><select v-model="form.categoryId" class="form-select" required><option v-for="c in catStore.categories" :key="c.id" :value="c.id">{{ localized(c, 'name') }}</option></select></div>
        <div class="col-md-4"><label class="form-label">{{ t('products.brand') }}</label><select v-model="form.brandId" class="form-select" required><option v-for="b in catStore.brands" :key="b.id" :value="b.id">{{ b.name }}</option></select></div>
        <div class="col-md-4"><label class="form-label">{{ t('admin.price') }}</label><input v-model="form.price" type="number" step="0.01" min="0.01" class="form-control" required /></div>
        <div class="col-md-4"><label class="form-label">{{ t('admin.discountPrice') }}</label><input v-model="form.discountPrice" type="number" step="0.01" min="0" class="form-control" /></div>
        <div class="col-md-4"><label class="form-label">{{ t('admin.stock') }}</label><input v-model="form.stock" type="number" min="0" class="form-control" required /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.shortDescEn') }}</label><input v-model="form.shortDesc" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.shortDescAr') }}</label><input v-model="form.shortDescAr" dir="rtl" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.descEn') }}</label><textarea v-model="form.description" rows="3" class="form-control" required minlength="10"></textarea></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.descAr') }}</label><textarea v-model="form.descriptionAr" dir="rtl" rows="3" class="form-control"></textarea></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.colorsCsv') }}</label><input v-model="form.colors" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.sizesCsv') }}</label><input v-model="form.sizes" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.material') }}</label><input v-model="form.material" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.dimensions') }}</label><input v-model="form.dimensions" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.weight') }}</label><input v-model="form.weight" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">{{ t('admin.warranty') }}</label><input v-model="form.warranty" class="form-control" /></div>
        <div class="col-12 d-flex flex-wrap gap-3">
          <div class="form-check"><input id="f1" v-model="form.isActive" type="checkbox" class="form-check-input" /><label for="f1" class="form-check-label">{{ t('admin.active') }}</label></div>
          <div class="form-check"><input id="f2" v-model="form.isFeatured" type="checkbox" class="form-check-input" /><label for="f2" class="form-check-label">{{ t('admin.featured') }}</label></div>
          <div class="form-check"><input id="f3" v-model="form.isBestSeller" type="checkbox" class="form-check-input" /><label for="f3" class="form-check-label">{{ t('admin.bestSeller') }}</label></div>
          <div class="form-check"><input id="f4" v-model="form.isNewArrival" type="checkbox" class="form-check-input" /><label for="f4" class="form-check-label">{{ t('admin.newArrival') }}</label></div>
        </div>
        <div class="col-12">
          <label class="form-label">{{ t('admin.imagesHint') }}</label>
          <div class="d-flex flex-wrap gap-2 mb-2">
            <div v-for="(img, i) in form.images" :key="i" class="position-relative">
              <img :src="resolveImageUrl(img.url)" alt="" class="rounded-2" style="width: 80px; height: 64px; object-fit: cover" @error="onImageError" />
              <button type="button" class="btn btn-sm btn-danger position-absolute top-0 end-0 p-0 px-1" aria-label="Remove image" @click="form.images.splice(i, 1)">×</button>
            </div>
          </div>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple class="form-control mb-2" :disabled="uploading" @change="onFiles" />
          <div class="input-group"><input v-model="imageUrlInput" class="form-control" :placeholder="t('admin.imageUrlPlaceholder')" /><button type="button" class="btn btn-furnova-outline" @click="addImageUrl">{{ t('admin.addUrl') }}</button></div>
        </div>
      </form>
      <template #footer>
        <button class="btn btn-furnova-outline" @click="showForm = false">{{ t('account.cancel') }}</button>
        <button class="btn btn-furnova" form="productForm" :disabled="saving || uploading">{{ saving ? t('auth.saving') : t('admin.saveProduct') }}</button>
      </template>
    </AppModal>
  </div>
</template>
