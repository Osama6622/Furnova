import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, RouterLinkStub } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';

vi.mock('@/services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from '@/services/api';
import i18n, { setLocale } from '@/i18n';
import { useAssistantStore } from '@/stores/assistantStore';
import { useCartStore } from '@/stores/cartStore';
import { useCurrencyStore } from '@/stores/currencyStore';
import ShoppingAssistant from '@/components/assistant/ShoppingAssistant.vue';

const sampleProduct = {
  id: 'prod-1',
  slug: 'soren-sofa',
  name: 'Soren Bouclé Sofa',
  nameAr: 'كنبة سورين بوكليه',
  price: 1899,
  discountPrice: 1599,
  effectivePrice: 1599,
  stock: 8,
  avgRating: 4.8,
  image: 'https://example.com/sofa.jpg',
  images: [{ url: 'https://example.com/sofa.jpg' }],
  category: { name: 'Sofas & Couches', nameAr: 'الكنب والأرائك', slug: 'sofas-couches' },
};

const sampleBundle = {
  room: 'living',
  titleEn: 'Living Room Edit',
  titleAr: 'تنسيق غرفة المعيشة',
  totalUsd: 1999,
  withinBudget: true,
  items: [
    sampleProduct,
    {
      id: 'prod-2',
      slug: 'luma-lamp',
      name: 'Luma Brass Lamp',
      nameAr: 'مصباح لوما النحاسي',
      price: 400,
      discountPrice: null,
      effectivePrice: 400,
      stock: 5,
      avgRating: 4.7,
      image: 'https://example.com/lamp.jpg',
      images: [{ url: 'https://example.com/lamp.jpg' }],
      category: { name: 'Lighting', nameAr: 'الإضاءة', slug: 'lighting' },
    },
  ],
};

function mountAssistant() {
  return mount(ShoppingAssistant, {
    global: {
      plugins: [i18n],
      stubs: { RouterLink: RouterLinkStub },
    },
  });
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  setLocale('en');
  setActivePinia(createPinia());
  vi.clearAllMocks();
});

describe('assistantStore', () => {
  it('toggles visibility, sends messages, persists to sessionStorage, and clears chat', async () => {
    const store = useAssistantStore();
    expect(store.isOpen).toBe(false);
    store.open();
    expect(store.isOpen).toBe(true);

    api.post.mockResolvedValue({
      data: {
        data: {
          reply: 'Here is a great walnut table.',
          products: [sampleProduct],
          bundle: null,
          suggestions: ['Show lighting'],
          mode: 'catalog-fallback',
        },
      },
    });

    await store.sendMessage('Walnut table');
    expect(api.post).toHaveBeenCalledWith(
      '/assistant/chat',
      expect.objectContaining({
        locale: 'en',
        currency: 'USD',
        messages: [{ role: 'user', content: 'Walnut table' }],
      }),
      expect.any(Object)
    );
    expect(store.messages).toHaveLength(2);
    expect(store.messages[1].products).toHaveLength(1);
    expect(JSON.parse(sessionStorage.getItem('furnova_assistant_messages'))).toHaveLength(2);

    store.clearChat();
    expect(store.messages).toHaveLength(0);
    expect(sessionStorage.getItem('furnova_assistant_messages')).toBeNull();
  });

  it('captures API failures cleanly without losing user prompt', async () => {
    const store = useAssistantStore();
    api.post.mockRejectedValue({ friendlyMessage: 'Service busy' });
    await store.sendMessage('Hello');
    expect(store.messages).toHaveLength(1);
    expect(store.error).toBe('Service busy');
  });
});

describe('ShoppingAssistant.vue', () => {
  it('opens on FAB click, displays recommended products and adds single item to cart', async () => {
    const cart = useCartStore();
    const addSpy = vi.spyOn(cart, 'addItem');
    const currency = useCurrencyStore();
    currency.setCurrency('USD');

    api.post.mockResolvedValue({
      data: {
        data: {
          reply: 'Our top sofa pick is in stock.',
          products: [sampleProduct],
          bundle: null,
          suggestions: [],
          mode: 'catalog-fallback',
        },
      },
    });

    const w = mountAssistant();
    await w.find('button.assistant-fab').trigger('click');
    expect(w.find('.assistant-panel').exists()).toBe(true);

    await w.find('input.assistant-input').setValue('Recommend a sofa');
    await w.find('form.assistant-footer').trigger('submit');
    await new Promise((r) => setTimeout(r));

    expect(w.text()).toContain('Our top sofa pick is in stock.');
    expect(w.text()).toContain('Soren Bouclé Sofa');
    expect(w.text()).toContain('$1,599.00');

    await w.find('.assistant-product-card button.btn-furnova').trigger('click');
    await new Promise((r) => setTimeout(r));
    expect(addSpy).toHaveBeenCalledTimes(1);
    expect(cart.itemCount).toBe(1);
  });

  it('adds an entire curated room bundle to cart with one click', async () => {
    const cart = useCartStore();
    const addSpy = vi.spyOn(cart, 'addItem');

    api.post.mockResolvedValue({
      data: {
        data: {
          reply: 'Here is your coordinated living room edit.',
          products: [],
          bundle: sampleBundle,
          suggestions: [],
          mode: 'catalog-fallback',
        },
      },
    });

    const w = mountAssistant();
    await w.find('button.assistant-fab').trigger('click');
    await w.find('input.assistant-input').setValue('Furnish my living room');
    await w.find('form.assistant-footer').trigger('submit');
    await new Promise((r) => setTimeout(r));

    expect(w.text()).toContain('Living Room Edit');
    expect(w.text()).toContain('$1,999.00');

    await w.find('.assistant-bundle-footer button').trigger('click');
    await new Promise((r) => setTimeout(r));

    expect(addSpy).toHaveBeenCalledTimes(2);
    expect(cart.itemCount).toBe(2);
  });

  it('renders Arabic labels when locale is ar', async () => {
    setLocale('ar');
    const w = mountAssistant();
    expect(w.find('button.assistant-fab').text()).toContain('مستشار الأثاث');
    await w.find('button.assistant-fab').trigger('click');
    expect(w.text()).toContain('مستشار فورنوفا للتصميم');
    expect(w.text()).toContain('كيف أساعدك في تنسيق منزلك؟');
  });
});
