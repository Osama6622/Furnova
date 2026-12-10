import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/services/api';

export const useOrdersStore = defineStore('orders', () => {
  const orders = ref([]);
  const currentOrder = ref(null);
  const loading = ref(false);

  async function fetchMyOrders() {
    loading.value = true;
    try {
      const { data } = await api.get('/orders');
      orders.value = data.data.orders;
      return orders.value;
    } finally {
      loading.value = false;
    }
  }

  async function fetchOrderById(id) {
    loading.value = true;
    try {
      const { data } = await api.get(`/orders/${id}`);
      currentOrder.value = data.data.order;
      return currentOrder.value;
    } finally {
      loading.value = false;
    }
  }

  async function placeOrder(payload) {
    loading.value = true;
    try {
      const { data } = await api.post('/orders', payload);
      currentOrder.value = data.data.order;
      return data.data.order;
    } finally {
      loading.value = false;
    }
  }

  async function cancelOrder(id) {
    const { data } = await api.put(`/orders/${id}/cancel`);
    currentOrder.value = data.data.order;
    const idx = orders.value.findIndex((o) => o.id === id);
    if (idx !== -1) orders.value[idx] = data.data.order;
    return data.data.order;
  }

  return {
    orders,
    currentOrder,
    loading,
    fetchMyOrders,
    fetchOrderById,
    placeOrder,
    cancelOrder,
  };
});
