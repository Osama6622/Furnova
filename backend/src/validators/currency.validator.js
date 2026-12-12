import { z } from 'zod';

export const updateCurrencySchema = z
  .object({
    rate: z.coerce.number().positive('Exchange rate must be greater than 0').max(1000000).optional(),
    isActive: z.boolean().optional(),
    name: z.string().trim().min(2).max(60).optional(),
    nameAr: z.string().trim().max(60).optional().nullable(),
    symbol: z.string().trim().min(1).max(8).optional(),
    sortOrder: z.coerce.number().int().optional(),
  })
  .strict();
