import prisma from '../config/prisma.js';
import { roundMoney } from './pricing.js';

export const BASE_CURRENCY = 'USD';

/**
 * Loads an active currency from the database. Unknown or inactive codes fall
 * back to the base currency, so a tampered header can never break pricing.
 */
export async function resolveCurrency(code, client = prisma) {
  const wanted = String(code || BASE_CURRENCY).trim().toUpperCase();
  let currency = await client.currency.findFirst({ where: { code: wanted, isActive: true } });
  if (!currency) {
    currency = await client.currency.findUnique({ where: { code: BASE_CURRENCY } });
  }
  if (!currency) {
    return { code: BASE_CURRENCY, symbol: '$', rate: 1, decimals: 2 };
  }
  return { ...currency, rate: Number(currency.rate) };
}

/** Converts a base-currency (USD) amount to the given currency. */
export function convertFromBase(amount, currency) {
  return roundMoney(Number(amount) * Number(currency?.rate || 1));
}

/** Formats a base-currency amount in the given currency, e.g. "EGP 2,500.00". */
export function formatInCurrency(amount, currency) {
  const value = convertFromBase(amount, currency);
  const code = currency?.code || BASE_CURRENCY;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).format(value);
  } catch {
    return `${code} ${value.toFixed(2)}`;
  }
}
