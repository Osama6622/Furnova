import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/services/api';

export const CURRENCY_KEY = 'furnova_currency';
export const BASE_CURRENCY = 'USD';

// Used until the API responds (and if it is unreachable) so prices never render blank.
const FALLBACK = [
  { code: 'USD', name: 'US Dollar', nameAr: 'دولار أمريكي', symbol: '$', rate: 1, decimals: 2, isBase: true, isActive: true },
  { code: 'EGP', name: 'Egyptian Pound', nameAr: 'جنيه مصري', symbol: 'E£', rate: 50, decimals: 2, isBase: false, isActive: true },
  { code: 'SAR', name: 'Saudi Riyal', nameAr: 'ريال سعودي', symbol: 'SAR', rate: 3.75, decimals: 2, isBase: false, isActive: true },
];

function readSaved() {
  try {
    return localStorage.getItem(CURRENCY_KEY) || BASE_CURRENCY;
  } catch {
    return BASE_CURRENCY;
  }
}

export const useCurrencyStore = defineStore('currency', () => {
  const currencies = ref(FALLBACK);
  const code = ref(readSaved());

  const current = computed(
    () => currencies.value.find((c) => c.code === code.value) || currencies.value.find((c) => c.isBase) || FALLBACK[0]
  );
  const rate = computed(() => Number(current.value.rate) || 1);

  async function fetchCurrencies() {
    try {
      const { data } = await api.get('/currencies');
      if (data.data.currencies.length) currencies.value = data.data.currencies;
    } catch {
      /* keep fallback rates */
    }
    // If the saved currency was disabled by an admin, fall back to the base currency.
    if (!currencies.value.some((c) => c.code === code.value)) setCurrency(BASE_CURRENCY);
  }

  function setCurrency(next) {
    code.value = next;
    try {
      localStorage.setItem(CURRENCY_KEY, next);
    } catch {
      /* ignore */
    }
  }

  /** Base (USD) amount → selected currency amount. */
  function convert(amount) {
    return Math.round(Number(amount || 0) * rate.value * 100) / 100;
  }

  /** Selected currency amount → base (USD) amount. Used for price filters. */
  function toBase(amount) {
    return Math.round((Number(amount || 0) / rate.value) * 100) / 100;
  }

  return { currencies, code, current, rate, fetchCurrencies, setCurrency, convert, toBase };
});
