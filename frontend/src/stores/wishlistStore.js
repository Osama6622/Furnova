import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/services/api';
import { useAuthStore } from './authStore';

export const useWishlistStore = defineStore('wishlist', () => {
  const items = ref([]);
  const loading = ref(false);

  const count = computed(() => items.value.length);

  function isInWishlist(productId) {
    return items.value.some((i) => i.productId === productId);
  }

  async function fetchWishlist() {
    const auth = useAuthStore();
    if (!auth.isAuthenticated) {
      items.value = [];
      return;
    }
    loading.value = true;
    try {
      const { data } = await api.get('/wishlist');
      items.value = data.data.items;
    } finally {
      loading.value = false;
    }
  }

  async function toggleWishlist(productId) {
    if (isInWishlist(productId)) {
      return removeItem(productId);
    }
    return addItem(productId);
  }

  async function addItem(productId) {
    const { data } = await api.post('/wishlist', { productId });
    items.value = data.data.items;
    return true;
  }

  async function removeItem(productId) {
    const { data } = await api.delete(`/wishlist/${productId}`);
    items.value = data.data.items;
    return false;
  }

  function clearLocal() {
    items.value = [];
  }

  return {
    items,
    loading,
    count,
    isInWishlist,
    fetchWishlist,
    toggleWishlist,
    addItem,
    removeItem,
    clearLocal,
  };
});
