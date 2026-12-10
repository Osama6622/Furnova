<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import api from '@/services/api';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { useToastStore } from '@/stores/toastStore';
import AppModal from '@/components/common/AppModal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { formatPrice, resolveImageUrl, onImageError } from '@/utils/formatters';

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
  name: '', sku: '', description: '', shortDesc: '', price: '', discountPrice: '', stock: 0,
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
    name: form.name, sku: form.sku, description: form.description, shortDesc: form.shortDesc || null,
    price: Number(form.price), discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
    stock: Number(form.stock), categoryId: form.categoryId, brandId: form.brandId,
    isFeatured: form.isFeatured, isBestSeller: form.isBestSeller, isNewArrival: form.isNewArrival, isActive: form.isActive,
    colors: list(form.colors), sizes: list(form.sizes),
    material: form.material || null, dimensions: form.dimensions || null, weight: form.weight || null, warranty: form.warranty || null,
    images: form.images.map((i, idx) => ({ url: i.url, isPrimary: idx === 0 })),
  };
  try {
    if (editingId.value) await api.put(`/products/${editingId.value}`, payload);
    else await api.post('/products', payload);
    toast.success(editingId.value ? 'Product updated.' : 'Product created.');
    showForm.value = false;
    await load();
  } catch (err) {
    toast.error(err.response?.data?.details?.[0] ? `${err.response.data.details[0].field}: ${err.response.data.details[0].message}` : err.friendlyMessage);
  } finally {
    saving.value = false;
  }
}

async function remove(p) {
  if (!confirm(`Delete "${p.name}"?`)) return;
  try {
    const { data } = await api.delete(`/products/${p.id}`);
    toast.success(data.message);
    await load();
  } catch (err) {
    toast.error(err.friendlyMessage);
  }
}

async function onFiles(e) {
  const files = e.target.files;
  if (!files.length) return;
  const fd = new FormData();
  [...files].forEach((f) => fd.append('images', f));
  uploading.value = true;
  try {
    const { data } = await api.post('/products/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    data.data.urls.forEach((url) => form.images.push({ url }));
    toast.success('Images uploaded.');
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

let t;
watch(search, () => { clearTimeout(t); t = setTimeout(() => { page.value = 1; load(); }, 300); });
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
      <h1 class="mb-0">Products</h1>
      <div class="d-flex gap-2"><input v-model="search" type="search" class="form-control" placeholder="Search products" aria-label="Search" /><button class="btn btn-furnova text-nowrap" @click="openNew"><i class="bi bi-plus-lg me-1"></i>New product</button></div>
    </div>
    <LoadingSpinner v-if="loading" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
        <tbody>
          <tr v-if="!products.length"><td colspan="6" class="text-center text-muted-warm py-4">No products found.</td></tr>
          <tr v-for="p in products" :key="p.id">
            <td><div class="d-flex align-items-center gap-2"><img :src="resolveImageUrl(p.images?.[0]?.url)" alt="" class="rounded-2" style="width: 44px; height: 44px; object-fit: cover" @error="onImageError" /><div><div class="fw-medium">{{ p.name }}</div><small class="text-muted-warm">{{ p.sku }}</small></div></div></td>
            <td>{{ p.category.name }}</td>
            <td>{{ formatPrice(p.discountPrice || p.price) }}<small v-if="p.discountPrice" class="text-muted-warm text-decoration-line-through ms-1">{{ formatPrice(p.price) }}</small></td>
            <td><span :class="p.stock <= 5 ? 'text-danger fw-medium' : ''">{{ p.stock }}</span></td>
            <td><span class="badge rounded-pill" :class="p.isActive ? 'bg-success-subtle text-success-emphasis' : 'bg-secondary-subtle'">{{ p.isActive ? 'Active' : 'Hidden' }}</span></td>
            <td class="text-end text-nowrap"><button class="btn btn-sm btn-furnova-outline me-1" @click="openEdit(p)">Edit</button><button class="btn btn-sm btn-outline-danger" @click="remove(p)">Delete</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <nav v-if="pagination.totalPages > 1" class="mt-3 d-flex justify-content-center gap-2 align-items-center">
      <button class="btn btn-sm btn-furnova-outline" :disabled="page <= 1" @click="page--">Previous</button>
      <span class="small">Page {{ pagination.page }} of {{ pagination.totalPages }}</span>
      <button class="btn btn-sm btn-furnova-outline" :disabled="page >= pagination.totalPages" @click="page++">Next</button>
    </nav>

    <AppModal v-if="showForm" :title="editingId ? 'Edit product' : 'New product'" size="modal-lg" @close="showForm = false">
      <form id="productForm" class="row g-3" @submit.prevent="save">
        <div class="col-md-8"><label class="form-label">Name</label><input v-model="form.name" class="form-control" required /></div>
        <div class="col-md-4"><label class="form-label">SKU</label><input v-model="form.sku" class="form-control" required /></div>
        <div class="col-md-6"><label class="form-label">Category</label><select v-model="form.categoryId" class="form-select" required><option v-for="c in catStore.categories" :key="c.id" :value="c.id">{{ c.name }}</option></select></div>
        <div class="col-md-6"><label class="form-label">Brand</label><select v-model="form.brandId" class="form-select" required><option v-for="b in catStore.brands" :key="b.id" :value="b.id">{{ b.name }}</option></select></div>
        <div class="col-md-4"><label class="form-label">Price ($)</label><input v-model="form.price" type="number" step="0.01" min="0.01" class="form-control" required /></div>
        <div class="col-md-4"><label class="form-label">Discount price ($)</label><input v-model="form.discountPrice" type="number" step="0.01" min="0" class="form-control" /></div>
        <div class="col-md-4"><label class="form-label">Stock</label><input v-model="form.stock" type="number" min="0" class="form-control" required /></div>
        <div class="col-12"><label class="form-label">Short description</label><input v-model="form.shortDesc" class="form-control" /></div>
        <div class="col-12"><label class="form-label">Description</label><textarea v-model="form.description" rows="3" class="form-control" required minlength="10"></textarea></div>
        <div class="col-md-6"><label class="form-label">Colours (comma-separated)</label><input v-model="form.colors" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">Sizes (comma-separated)</label><input v-model="form.sizes" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">Material</label><input v-model="form.material" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">Dimensions</label><input v-model="form.dimensions" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">Weight</label><input v-model="form.weight" class="form-control" /></div>
        <div class="col-md-6"><label class="form-label">Warranty</label><input v-model="form.warranty" class="form-control" /></div>
        <div class="col-12 d-flex flex-wrap gap-3">
          <div class="form-check"><input id="f1" v-model="form.isActive" type="checkbox" class="form-check-input" /><label for="f1" class="form-check-label">Active</label></div>
          <div class="form-check"><input id="f2" v-model="form.isFeatured" type="checkbox" class="form-check-input" /><label for="f2" class="form-check-label">Featured</label></div>
          <div class="form-check"><input id="f3" v-model="form.isBestSeller" type="checkbox" class="form-check-input" /><label for="f3" class="form-check-label">Best seller</label></div>
          <div class="form-check"><input id="f4" v-model="form.isNewArrival" type="checkbox" class="form-check-input" /><label for="f4" class="form-check-label">New arrival</label></div>
        </div>
        <div class="col-12">
          <label class="form-label">Images (first image is primary)</label>
          <div class="d-flex flex-wrap gap-2 mb-2">
            <div v-for="(img, i) in form.images" :key="i" class="position-relative">
              <img :src="resolveImageUrl(img.url)" alt="" class="rounded-2" style="width: 80px; height: 64px; object-fit: cover" @error="onImageError" />
              <button type="button" class="btn btn-sm btn-danger position-absolute top-0 end-0 p-0 px-1" aria-label="Remove image" @click="form.images.splice(i, 1)">×</button>
            </div>
          </div>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple class="form-control mb-2" :disabled="uploading" @change="onFiles" />
          <div class="input-group"><input v-model="imageUrlInput" class="form-control" placeholder="…or paste an image URL" /><button type="button" class="btn btn-furnova-outline" @click="addImageUrl">Add URL</button></div>
        </div>
      </form>
      <template #footer>
        <button class="btn btn-furnova-outline" @click="showForm = false">Cancel</button>
        <button class="btn btn-furnova" form="productForm" :disabled="saving || uploading">{{ saving ? 'Saving…' : 'Save product' }}</button>
      </template>
    </AppModal>
  </div>
</template>
