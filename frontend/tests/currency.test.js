import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';

vi.mock('@/services/api', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));

import api from '@/services/api';
import { setLocale } from '@/i18n';
import { useCurrencyStore } from '@/stores/currencyStore';
import { formatPrice, formatOrderPrice, formatBase } from '@/utils/formatters';

beforeEach(() => {
  localStorage.clear();
  setLocale('en');
  setActivePinia(createPinia());
  vi.clearAllMocks();
});

describe('currencyStore', () => {
  it('defaults to USD and converts both ways', () => {
    const c = useCurrencyStore();
    expect(c.code).toBe('USD');
    c.setCurrency('EGP');
    expect(c.convert(100)).toBe(5000);
    expect(c.toBase(5000)).toBe(100);
    expect(localStorage.getItem('furnova_currency')).toBe('EGP');
  });

  it('loads rates from the API and falls back to USD if the saved currency was disabled', async () => {
    localStorage.setItem('furnova_currency', 'SAR');
    const c = useCurrencyStore();
    api.get.mockResolvedValue({ data: { data: { currencies: [
      { code: 'USD', name: 'US Dollar', rate: 1, isBase: true },
      { code: 'EGP', name: 'Egyptian Pound', rate: 48.5, isBase: false },
    ] } } });
    await c.fetchCurrencies();
    expect(c.code).toBe('USD');
    c.setCurrency('EGP');
    expect(c.rate).toBe(48.5);
  });
});

describe('price formatting', () => {
  it('converts prices to the selected currency', () => {
    const c = useCurrencyStore();
    expect(formatPrice(100)).toBe('$100.00');
    c.setCurrency('SAR');
    expect(formatPrice(100)).toBe('SAR\u00a0375.00');
    c.setCurrency('EGP');
    expect(formatPrice(100)).toContain('5,000.00');
    expect(formatBase(100)).toBe('$100.00');
  });

  it('uses the order snapshot rate, not today\'s rate', () => {
    const c = useCurrencyStore();
    c.setCurrency('USD');
    const order = { currency: 'EGP', exchangeRate: '47.25' };
    expect(formatOrderPrice(10, order)).toContain('472.50');
  });

  it('renders Arabic currency labels with Western digits', () => {
    useCurrencyStore().setCurrency('SAR');
    setLocale('ar');
    const out = formatPrice(100);
    expect(out).toContain('375.00');
    expect(out).toMatch(/ر\.س/);
  });
});
