import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, RouterLinkStub } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';

vi.mock('@/services/api', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn(), currentRoute: { value: { fullPath: '/' } } }) }));

import ProductCard from '@/components/common/ProductCard.vue';
import StarRating from '@/components/common/StarRating.vue';
import OrderStatusBadge from '@/components/common/OrderStatusBadge.vue';
import i18n, { setLocale, localized } from '@/i18n';
import { useCartStore } from '@/stores/cartStore';
import { formatPrice, discountPercent } from '@/utils/formatters';

const product = {
  id: 'p1', slug: 'oak-chair', name: 'Oak Chair', nameAr: 'كرسي من البلوط', price: 500, discountPrice: 400, stock: 3, avgRating: 4.5,
  reviewCount: 10, brand: { name: 'Nordhaus' }, category: { name: 'Chairs', nameAr: 'الكراسي' }, images: [{ url: 'https://example.com/a.jpg' }],
};

const mountCard = (p = product) =>
  mount(ProductCard, { props: { product: p }, global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } });

beforeEach(() => {
  localStorage.clear();
  setLocale('en');
  setActivePinia(createPinia());
});

describe('ProductCard', () => {
  it('renders name, discount price and badge', () => {
    const w = mountCard();
    expect(w.text()).toContain('Oak Chair');
    expect(w.text()).toContain('$400.00');
    expect(w.text()).toContain('-20%');
  });

  it('adds the product to the cart on click', async () => {
    const cart = useCartStore();
    const w = mountCard();
    await w.find('button.btn-furnova').trigger('click');
    await new Promise((r) => setTimeout(r));
    expect(cart.itemCount).toBe(1);
  });

  it('disables the add button when sold out', () => {
    const w = mountCard({ ...product, stock: 0 });
    expect(w.find('button.btn-furnova').attributes('disabled')).toBeDefined();
    expect(w.text()).toContain('Sold Out');
  });
});

describe('small components & helpers', () => {
  it('StarRating renders five stars and the count', () => {
    const w = mount(StarRating, { props: { rating: 4, count: 12 } });
    expect(w.findAll('i')).toHaveLength(5);
    expect(w.findAll('.bi-star-fill')).toHaveLength(4);
    expect(w.text()).toContain('(12)');
  });

  it('OrderStatusBadge shows the status', () => {
    expect(mount(OrderStatusBadge, { props: { status: 'SHIPPED' }, global: { plugins: [i18n] } }).text()).toBe('Shipped');
    setLocale('ar');
    expect(mount(OrderStatusBadge, { props: { status: 'SHIPPED' }, global: { plugins: [i18n] } }).text()).toBe('تم الشحن');
  });

  it('switches to Arabic and sets RTL direction', () => {
    setLocale('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(localized(product, 'name')).toBe('كرسي من البلوط');
    const w = mountCard();
    expect(w.text()).toContain('كرسي من البلوط');
  });

  it('formatters', () => {
    expect(formatPrice(1234.5)).toBe('$1,234.50');
    expect(discountPercent(200, 150)).toBe(25);
    expect(discountPercent(200, null)).toBe(0);
  });
});
