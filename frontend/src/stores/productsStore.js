import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/services/api';

const RECENTLY_VIEWED_KEY = 'furnova_recently_viewed';

export const useProductsStore = defineStore('products', () => {
  const products = ref([]);
  const pagination = ref({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const currentProduct = ref(null);
  const relatedProducts = ref([]);
  const recentlyViewed = ref(JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]'));
  const loading = ref(false);
  const error = ref(null);

  async function fetchProducts(params = {}) {
    loading.value = true;
    error.value = null;
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const { data } = await api.get('/products', { params: cleanParams });
      products.value = data.data.products;
      pagination.value = data.data.pagination;
      return data.data;
    } catch (err) {
      error.value = err.friendlyMessage;
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function fetchProductById(idOrSlug) {
    loading.value = true;
    error.value = null;
    try {
      const { data } = await api.get(`/products/${idOrSlug}`);
      currentProduct.value = data.data.product;
      relatedProducts.value = data.data.relatedProducts || [];
      trackRecentlyViewed(data.data.product);
      return data.data;
    } catch (err) {
      error.value = err.friendlyMessage;
      throw err;
    } finally {
      loading.value = false;
    }
  }

  function trackRecentlyViewed(product) {
    if (!product?.id) return;
    const summary = {
      id: product.id,
      slug: product.slug,
      name: product.name,
      nameAr: product.nameAr || null,
      shortDesc: product.shortDesc || null,
      shortDescAr: product.shortDescAr || null,
      price: product.price,
      discountPrice: product.discountPrice,
      avgRating: product.avgRating,
      reviewCount: product.reviewCount,
      stock: product.stock,
      category: product.category,
      brand: product.brand,
      images: product.images?.slice(0, 1) || [],
    };
    const filtered = recentlyViewed.value.filter((p) => p.id !== product.id);
    recentlyViewed.value = [summary, ...filtered].slice(0, 6);
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(recentlyViewed.value));
  }

  async function submitReview(productId, payload) {
    const { data } = await api.post(`/products/${productId}/reviews`, payload);
    await fetchProductById(productId);
    return data.data.review;
  }

  return {
    products,
    pagination,
    currentProduct,
    relatedProducts,
    recentlyViewed,
    loading,
    error,
    fetchProducts,
    fetchProductById,
    submitReview,
  };
});
