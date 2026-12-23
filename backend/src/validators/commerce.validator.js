import { z } from 'zod';

export const addCartItemSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(50),
  selectedColor: z.string().trim().max(60).optional().default(''),
  selectedSize: z.string().trim().max(60).optional().default(''),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(50),
});

export const mergeCartSchema = z.object({
  items: z.array(addCartItemSchema).default([]),
});

export const createOrderSchema = z.object({
  shippingName: z.string().trim().min(2, 'Full name is required').max(120),
  shippingEmail: z.string().trim().email('Valid email is required'),
  shippingPhone: z.string().trim().min(5, 'Phone number is required').max(30),
  shippingStreet: z.string().trim().min(3, 'Street address is required').max(200),
  shippingCity: z.string().trim().min(2, 'City is required').max(100),
  shippingState: z.string().trim().min(2, 'State/Province is required').max(100),
  shippingPostalCode: z.string().trim().min(3, 'Postal code is required').max(30),
  shippingCountry: z.string().trim().min(2, 'Country is required').max(100).default('United States'),
  shippingMethod: z.enum(['STANDARD', 'EXPRESS', 'WHITE_GLOVE']).default('STANDARD'),
  paymentMethod: z.enum(['COD', 'MOCK_CARD', 'PAYMOB']),
  couponCode: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  cardDetails: z
    .object({
      cardholderName: z.string().trim().min(2).optional(),
      cardNumber: z.string().trim().min(12).max(24).optional(),
      expiry: z.string().trim().min(4).max(7).optional(),
      cvc: z.string().trim().min(3).max(4).optional(),
    })
    .optional()
    .nullable(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
  trackingNumber: z.string().trim().max(100).optional().nullable(),
});
