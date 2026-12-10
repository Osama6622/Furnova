import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listBrands = asyncHandler(async (_req, res) => {
  const brands = await prisma.brand.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { products: { where: { isActive: true } } },
      },
    },
  });

  res.json({
    success: true,
    data: {
      brands: brands.map((b) => ({
        ...b,
        productCount: b._count.products,
      })),
    },
  });
});
