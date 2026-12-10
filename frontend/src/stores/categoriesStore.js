import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/services/api';

export const useCategoriesStore = defineStore('categories', () => {
  const categories = ref([]);
  const brands = ref([]);
  const loading = ref(false);
  const error = ref(null);

  async function fetchCategories(force = false) {
    if (categories.value.length > 0 && !force) return categories.value;
    loading.value = true;
    error.value = null;
    try {
      const { data } = await api.get('/categories');
      categories.value = data.data.categories;
      return categories.value;
    } catch (err) {
      error.value = err.friendlyMessage;
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function fetchBrands(force = false) {
    if (brands.value.length > 0 && !force) return brands.value;
    try {
      const { data } = await api.get('/brands');
      brands.value = data.data.brands;
      return brands.value;
    } catch (err) {
      error.value = err.friendlyMessage;
      throw err;
    }
  }

  return {
    categories,
    brands,
    loading,
    error,
    fetchCategories,
    fetchBrands,
  };
});
