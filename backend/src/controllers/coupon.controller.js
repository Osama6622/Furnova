import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { evaluateCoupon } from '../utils/pricing.js';
import { resolveCurrency, formatInCurrency } from '../utils/currency.js';

function formatCoupon(c) {
  return {
    ...c,
    discountValue: Number(c.discountValue),
    minOrderAmount: c.minOrderAmount !== null ? Number(c.minOrderAmount) : null,
    maxDiscount: c.maxDiscount !== null ? Number(c.maxDiscount) : null,
  };
}

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal = 0 } = req.body;
  const coupon = await prisma.coupon.findUnique({
    where: { code: code.trim().toUpperCase() },
  });

  const currency = await resolveCurrency(req.headers['x-currency']);
  const discountAmount = evaluateCoupon(coupon, Number(subtotal), (v) => formatInCurrency(v, currency));

  res.json({
    success: true,
    message: `Coupon "${coupon.code}" applied!`,
    data: {
      coupon: formatCoupon(coupon),
      discountAmount,
    },
  });
});

export const listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: 'desc' },
  });
  res.json({
    success: true,
    data: { coupons: coupons.map(formatCoupon) },
  });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await prisma.coupon.create({ data: req.body });
  res.status(201).json({
    success: true,
    message: 'Coupon created successfully.',
    data: { coupon: formatCoupon(coupon) },
  });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Coupon not found.', 404);
  }

  const coupon = await prisma.coupon.update({
    where: { id },
    data: req.body,
  });

  res.json({
    success: true,
    message: 'Coupon updated successfully.',
    data: { coupon: formatCoupon(coupon) },
  });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Coupon not found.', 404);
  }

  await prisma.coupon.delete({ where: { id } });
  res.json({ success: true, message: 'Coupon deleted successfully.' });
});
