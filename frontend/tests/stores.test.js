import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';

vi.mock('@/services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from '@/services/api';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useProductsStore } from '@/stores/productsStore';

const product = {
  id: 'p1', slug: 'sofa', name: 'Sofa', price: 1000, discountPrice: 800, stock: 5,
  colors: ['Ivory'], sizes: ['L'], images: [{ url: 'x.jpg' }],
};

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
  vi.clearAllMocks();
});

describe('cartStore (guest)', () => {
  it('adds items, merges duplicates and persists to localStorage', async () => {
    const cart = useCartStore();
    await cart.addItem(product, 1);
    await cart.addItem(product, 2);
    expect(cart.items).toHaveLength(1);
    expect(cart.itemCount).toBe(3);
    expect(cart.subtotal).toBe(2400);
    expect(JSON.parse(localStorage.getItem('furnova_guest_cart'))).toHaveLength(1);
  });

  it('caps quantity at stock, updates and removes', async () => {
    const cart = useCartStore();
    await cart.addItem(product, 1);
    const id = cart.items[0].id;
    await cart.updateQuantity(id, 99);
    expect(cart.items[0].quantity).toBe(5);
    await cart.updateQuantity(id, 0);
    expect(cart.items).toHaveLength(0);
  });

  it('computes shipping, tax and total with coupon', async () => {
    const cart = useCartStore();
    await cart.addItem(product, 1); // subtotal 800
    expect(cart.estimatedShipping).toBe(49);
    cart.couponDiscount = 100;
    expect(cart.estimatedTax).toBe(56); // (800-100)*8%
    expect(cart.total).toBe(805);
    await cart.addItem(product, 1); // subtotal 1600 → free shipping
    expect(cart.estimatedShipping).toBe(0);
  });

  it('applies a coupon through the API', async () => {
    const cart = useCartStore();
    api.post.mockResolvedValue({ data: { data: { coupon: { code: 'SAVE50' }, discountAmount: 50 } } });
    await cart.applyCoupon('SAVE50');
    expect(cart.appliedCoupon.code).toBe('SAVE50');
    expect(cart.couponDiscount).toBe(50);
    cart.removeCoupon();
    expect(cart.couponDiscount).toBe(0);
  });

  it('merges guest cart to the server after login', async () => {
    const cart = useCartStore();
    await cart.addItem(product, 2);
    api.post.mockResolvedValue({ data: { data: { cart: { items: [{ id: 's1', quantity: 2, unitPrice: 800 }] } } } });
    await cart.mergeGuestCartAfterLogin();
    expect(api.post).toHaveBeenCalledWith('/cart/merge', { items: [expect.objectContaining({ productId: 'p1', quantity: 2 })] });
    expect(JSON.parse(localStorage.getItem('furnova_guest_cart'))).toEqual([]);
    expect(cart.items[0].id).toBe('s1');
  });
});

describe('authStore', () => {
  it('logs in, stores the token and exposes role getters', async () => {
    const auth = useAuthStore();
    api.post.mockResolvedValue({ data: { data: { token: 'tkn', user: { id: '1', firstName: 'A', lastName: 'B', role: 'ADMIN' } } } });
    await auth.login({ email: 'a@b.c', password: 'x' });
    expect(auth.isAuthenticated).toBe(true);
    expect(auth.isAdmin).toBe(true);
    expect(localStorage.getItem('furnova_token')).toBe('tkn');
    await auth.logout();
    expect(auth.isAuthenticated).toBe(false);
    expect(localStorage.getItem('furnova_token')).toBeNull();
  });
});

describe('wishlistStore', () => {
  it('toggles items via the API', async () => {
    const wl = useWishlistStore();
    api.post.mockResolvedValue({ data: { data: { items: [{ id: 'w', productId: 'p1' }] } } });
    await wl.toggleWishlist('p1');
    expect(wl.isInWishlist('p1')).toBe(true);
    api.delete.mockResolvedValue({ data: { data: { items: [] } } });
    await wl.toggleWishlist('p1');
    expect(wl.isInWishlist('p1')).toBe(false);
  });
});

describe('productsStore', () => {
  it('strips empty filters and stores pagination', async () => {
    const store = useProductsStore();
    api.get.mockResolvedValue({ data: { data: { products: [product], pagination: { total: 1, page: 1, totalPages: 1 } } } });
    await store.fetchProducts({ search: '', category: 'chairs', page: 1 });
    expect(api.get).toHaveBeenCalledWith('/products', { params: { category: 'chairs', page: 1 } });
    expect(store.products).toHaveLength(1);
  });

  it('tracks recently viewed products (max 6, no duplicates)', async () => {
    const store = useProductsStore();
    for (let i = 0; i < 8; i++) {
      api.get.mockResolvedValue({ data: { data: { product: { ...product, id: `p${i % 7}` }, relatedProducts: [] } } });
      await store.fetchProductById('x');
    }
    expect(store.recentlyViewed.length).toBeLessThanOrEqual(6);
    expect(new Set(store.recentlyViewed.map((p) => p.id)).size).toBe(store.recentlyViewed.length);
  });
});
