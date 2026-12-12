import { AppError } from './AppError.js';

export const SHIPPING_RATES = {
  STANDARD: { label: 'Standard Ground Delivery (5–7 business days)', price: 49, freeThreshold: 1000 },
  EXPRESS: { label: 'Express Freight Delivery (2–3 business days)', price: 99, freeThreshold: null },
  WHITE_GLOVE: { label: 'White-Glove In-Room Assembly', price: 149, freeThreshold: 2000 },
};

export const TAX_RATE = 0.08;

export function roundMoney(val) {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

export function getEffectivePrice(product) {
  const base = Number(product.price);
  const disc = product.discountPrice !== null && product.discountPrice !== undefined
    ? Number(product.discountPrice)
    : null;
  return disc !== null && disc > 0 && disc < base ? disc : base;
}

export function calculateShippingCost(subtotal, shippingMethod = 'STANDARD') {
  const rate = SHIPPING_RATES[shippingMethod] || SHIPPING_RATES.STANDARD;
  if (subtotal <= 0) return 0;
  if (rate.freeThreshold !== null && subtotal >= rate.freeThreshold) {
    return 0;
  }
  return rate.price;
}

export function evaluateCoupon(coupon, subtotal, formatMoney = (v) => `$${Number(v).toFixed(2)}`) {
  if (!coupon) {
    throw new AppError('Invalid coupon code.', 404);
  }
  if (!coupon.isActive) {
    throw new AppError('This coupon is no longer active.', 400);
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    throw new AppError('This coupon has expired.', 400);
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new AppError('This coupon has reached its usage limit.', 400);
  }
  if (coupon.minOrderAmount !== null && subtotal < Number(coupon.minOrderAmount)) {
    throw new AppError(
      `Minimum order amount of ${formatMoney(coupon.minOrderAmount)} required for this coupon.`,
      400
    );
  }

  let discount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discount = (subtotal * Number(coupon.discountValue)) / 100;
    if (coupon.maxDiscount !== null) {
      discount = Math.min(discount, Number(coupon.maxDiscount));
    }
  } else {
    discount = Number(coupon.discountValue);
  }

  discount = Math.min(discount, subtotal);
  return roundMoney(discount);
}

export function calculateOrderTotals({ subtotal, discountAmount = 0, shippingMethod = 'STANDARD' }) {
  const cleanSubtotal = roundMoney(subtotal);
  const cleanDiscount = roundMoney(Math.min(discountAmount, cleanSubtotal));
  const taxableAmount = Math.max(0, cleanSubtotal - cleanDiscount);
  const shippingCost = calculateShippingCost(cleanSubtotal, shippingMethod);
  const taxAmount = roundMoney(taxableAmount * TAX_RATE);
  const totalAmount = roundMoney(taxableAmount + shippingCost + taxAmount);

  return {
    subtotal: cleanSubtotal,
    discountAmount: cleanDiscount,
    shippingCost,
    taxAmount,
    totalAmount,
  };
}
