import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/services/api';
import { useAuthStore } from './authStore';

const GUEST_CART_KEY = 'furnova_guest_cart';

function loadGuestCart() {
  try {
    return JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveGuestCart(items) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
}

export const useCartStore = defineStore('cart', () => {
  const items = ref([]);
  const appliedCoupon = ref(null);
  const couponDiscount = ref(0);
  const loading = ref(false);

  const itemCount = computed(() =>
    items.value.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
  );

  const subtotal = computed(() =>
    Math.round(
      items.value.reduce((sum, item) => sum + Number(item.unitPrice) * Number(item.quantity), 0) * 100
    ) / 100
  );

  const estimatedShipping = computed(() => {
    if (subtotal.value <= 0) return 0;
    return subtotal.value >= 1000 ? 0 : 49;
  });

  const estimatedTax = computed(() => {
    const taxable = Math.max(0, subtotal.value - couponDiscount.value);
    return Math.round(taxable * 0.08 * 100) / 100;
  });

  const total = computed(() => {
    const taxable = Math.max(0, subtotal.value - couponDiscount.value);
    return Math.round((taxable + estimatedShipping.value + estimatedTax.value) * 100) / 100;
  });

  function formatGuestItems(raw) {
    return raw.map((item) => ({
      ...item,
      lineTotal: Math.round(Number(item.unitPrice) * Number(item.quantity) * 100) / 100,
    }));
  }

  async function fetchCart() {
    const auth = useAuthStore();
    if (!auth.isAuthenticated) {
      items.value = formatGuestItems(loadGuestCart());
      return;
    }
    loading.value = true;
    try {
      const { data } = await api.get('/cart');
      items.value = data.data.cart.items;
    } finally {
      loading.value = false;
    }
  }

  async function addItem(product, quantity = 1, selectedColor = '', selectedSize = '') {
    const auth = useAuthStore();
    const color = selectedColor || product.colors?.[0] || '';
    const size = selectedSize || product.sizes?.[0] || '';

    if (!auth.isAuthenticated) {
      const guest = loadGuestCart();
      const unitPrice = Number(product.discountPrice || product.price);
      const existing = guest.find(
        (i) => i.productId === product.id && i.selectedColor === color && i.selectedSize === size
      );
      if (existing) {
        existing.quantity = Math.min(product.stock || 50, existing.quantity + quantity);
      } else {
        guest.push({
          id: `guest-${product.id}-${color}-${size}`,
          productId: product.id,
          quantity,
          selectedColor: color,
          selectedSize: size,
          unitPrice,
          product: {
            id: product.id,
            name: product.name,
            nameAr: product.nameAr || null,
            slug: product.slug,
            price: Number(product.price),
            discountPrice: product.discountPrice ? Number(product.discountPrice) : null,
            stock: product.stock,
            image: product.images?.[0]?.url || product.image || null,
            category: product.category,
            brand: product.brand,
          },
        });
      }
      saveGuestCart(guest);
      items.value = formatGuestItems(guest);
      return;
    }

    const { data } = await api.post('/cart/items', {
      productId: product.id,
      quantity,
      selectedColor: color,
      selectedSize: size,
    });
    items.value = data.data.cart.items;
  }

  async function updateQuantity(itemId, quantity) {
    if (quantity < 1) return removeItem(itemId);
    const auth = useAuthStore();

    if (!auth.isAuthenticated) {
      const guest = loadGuestCart();
      const target = guest.find((i) => i.id === itemId);
      if (target) {
        target.quantity = Math.min(target.product?.stock || 50, quantity);
        saveGuestCart(guest);
        items.value = formatGuestItems(guest);
      }
      return;
    }

    const { data } = await api.put(`/cart/items/${itemId}`, { quantity });
    items.value = data.data.cart.items;
  }

  async function removeItem(itemId) {
    const auth = useAuthStore();

    if (!auth.isAuthenticated) {
      const guest = loadGuestCart().filter((i) => i.id !== itemId);
      saveGuestCart(guest);
      items.value = formatGuestItems(guest);
      if (guest.length === 0) removeCoupon();
      return;
    }

    const { data } = await api.delete(`/cart/items/${itemId}`);
    items.value = data.data.cart.items;
    if (items.value.length === 0) removeCoupon();
  }

  async function mergeGuestCartAfterLogin() {
    const guest = loadGuestCart();
    if (guest.length > 0) {
      const payload = guest.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        selectedColor: i.selectedColor || '',
        selectedSize: i.selectedSize || '',
      }));
      const { data } = await api.post('/cart/merge', { items: payload });
      items.value = data.data.cart.items;
      saveGuestCart([]);
    } else {
      await fetchCart();
    }
  }

  async function applyCoupon(code) {
    const { data } = await api.post('/coupons/validate', {
      code,
      subtotal: subtotal.value,
    });
    appliedCoupon.value = data.data.coupon;
    couponDiscount.value = data.data.discountAmount;
    return data.data;
  }

  function removeCoupon() {
    appliedCoupon.value = null;
    couponDiscount.value = 0;
  }

  function clearLocalState() {
    items.value = [];
    removeCoupon();
  }

  return {
    items,
    appliedCoupon,
    couponDiscount,
    loading,
    itemCount,
    subtotal,
    estimatedShipping,
    estimatedTax,
    total,
    fetchCart,
    addItem,
    updateQuantity,
    removeItem,
    mergeGuestCartAfterLogin,
    applyCoupon,
    removeCoupon,
    clearLocalState,
  };
});
