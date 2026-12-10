import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(180),
  sku: z.string().trim().min(2, 'SKU is required').max(60),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  shortDesc: z.string().trim().max(300).optional().nullable(),
  nameAr: z.string().trim().max(180).optional().nullable(),
  shortDescAr: z.string().trim().max(300).optional().nullable(),
  descriptionAr: z.string().trim().optional().nullable(),
  price: z.coerce.number().positive('Price must be greater than 0'),
  discountPrice: z.union([z.coerce.number().positive(), z.null(), z.literal('')]).optional().transform((v) => (v === '' ? null : v)),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative').default(0),
  categoryId: z.string().min(1, 'Category is required'),
  brandId: z.string().min(1, 'Brand is required'),
  isFeatured: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  colors: z.array(z.string().trim()).optional().default([]),
  sizes: z.array(z.string().trim()).optional().default([]),
  material: z.string().trim().max(200).optional().nullable(),
  dimensions: z.string().trim().max(150).optional().nullable(),
  weight: z.string().trim().max(80).optional().nullable(),
  warranty: z.string().trim().max(120).optional().nullable(),
  specifications: z.record(z.string()).optional().nullable(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        altText: z.string().optional().nullable(),
        isPrimary: z.boolean().optional().default(false),
      })
    )
    .optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(100),
  description: z.string().trim().max(500).optional().nullable(),
  nameAr: z.string().trim().max(100).optional().nullable(),
  descriptionAr: z.string().trim().max(500).optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  sortOrder: z.coerce.number().int().optional().default(0),
});

export const updateCategorySchema = createCategorySchema.partial();
