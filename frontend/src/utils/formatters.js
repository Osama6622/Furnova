import { getLocale } from '@/i18n';
import { useCurrencyStore } from '@/stores/currencyStore';

const UPLOADS_BASE = import.meta.env.VITE_UPLOADS_URL || 'http://localhost:5001/uploads';

export const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80';

function numberLocale() {
  // Arabic labels/symbols (e.g. "ج.م.‏") but Western digits, to match ratings and quantities.
  return getLocale() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
}

function currentCurrency() {
  try {
    const store = useCurrencyStore();
    return { code: store.current.code, rate: store.rate };
  } catch {
    return { code: 'USD', rate: 1 };
  }
}

/** Formats an already-converted amount in a specific currency (no conversion). */
export function formatMoney(value, code = 'USD') {
  try {
    return new Intl.NumberFormat(numberLocale(), {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value || 0));
  } catch {
    return `${code} ${Number(value || 0).toFixed(2)}`;
  }
}

/**
 * Formats a base-currency (USD) amount. By default it converts to the shopper's
 * selected currency. Pass { currency, rate } to use a fixed currency/rate
 * (e.g. the snapshot saved on an order).
 */
export function formatPrice(amount, opts = {}) {
  const sel = opts.currency ? { code: opts.currency, rate: Number(opts.rate ?? 1) } : currentCurrency();
  const value = Math.round(Number(amount || 0) * sel.rate * 100) / 100;
  return formatMoney(value, sel.code);
}

/** Formats an amount stored on an order using the currency and rate the customer paid with. */
export function formatOrderPrice(amount, order) {
  return formatPrice(amount, { currency: order?.currency || 'USD', rate: Number(order?.exchangeRate ?? 1) });
}

/** Formats an amount in the base currency (USD) — used for admin catalogue prices and revenue. */
export function formatBase(amount) {
  return formatPrice(amount, { currency: 'USD', rate: 1 });
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const loc = getLocale() === 'ar' ? 'ar-EG' : 'en-US';
  return new Intl.DateTimeFormat(loc, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(dateString));
}

export function resolveImageUrl(url) {
  if (!url) return FALLBACK_IMAGE;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    return `${UPLOADS_BASE.replace(/\/uploads$/, '')}${url}`;
  }
  return url;
}

export function onImageError(event) {
  if (event?.target && event.target.src !== FALLBACK_IMAGE) {
    event.target.src = FALLBACK_IMAGE;
  }
}

export function discountPercent(price, discountPrice) {
  const p = Number(price);
  const d = Number(discountPrice);
  if (!d || d >= p) return 0;
  return Math.round(((p - d) / p) * 100);
}
