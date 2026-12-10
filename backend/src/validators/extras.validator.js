import { z } from 'zod';

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1, 'Coupon code is required').max(40),
  subtotal: z.coerce.number().min(0).optional(),
});

export const createCouponSchema = z.object({
  code: z.string().trim().min(2, 'Coupon code is required').max(40).transform((s) => s.toUpperCase()),
  description: z.string().trim().max(300).optional().nullable(),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.coerce.number().positive('Discount value must be positive'),
  minOrderAmount: z.union([z.coerce.number().min(0), z.null(), z.literal('')]).optional().transform((v) => (v === '' ? null : v)),
  maxDiscount: z.union([z.coerce.number().positive(), z.null(), z.literal('')]).optional().transform((v) => (v === '' ? null : v)),
  usageLimit: z.union([z.coerce.number().int().positive(), z.null(), z.literal('')]).optional().transform((v) => (v === '' ? null : v)),
  expiresAt: z.union([z.string(), z.null(), z.literal('')]).optional().transform((v) => (v ? new Date(v) : null)),
  isActive: z.boolean().optional().default(true),
});

export const updateCouponSchema = createCouponSchema.partial();

export const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5),
  title: z.string().trim().max(120).optional().nullable(),
  comment: z.string().trim().min(5, 'Review comment must be at least 5 characters').max(1500),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(5).max(30),
  street: z.string().trim().min(3).max(200),
  apartment: z.string().trim().max(80).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(30),
  country: z.string().trim().min(2).max(100).default('United States'),
  isDefault: z.boolean().optional().default(false),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});
