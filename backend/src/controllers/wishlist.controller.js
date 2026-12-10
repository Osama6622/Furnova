import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function getOrCreateWishlist(userId) {
  let wishlist = await prisma.wishlist.findUnique({ where: { userId } });
  if (!wishlist) {
    wishlist = await prisma.wishlist.create({ data: { userId } });
  }
  return wishlist;
}

async function serializeWishlist(userId) {
  const wishlist = await getOrCreateWishlist(userId);
  const items = await prisma.wishlistItem.findMany({
    where: { wishlistId: wishlist.id },
    orderBy: { createdAt: 'desc' },
    include: {
      product: {
        include: {
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
          category: { select: { id: true, name: true, slug: true } },
          brand: { select: { id: true, name: true } },
        },
      },
    },
  });

  return items.map((item) => ({
    id: item.id,
    productId: item.productId,
    createdAt: item.createdAt,
    product: {
      ...item.product,
      price: Number(item.product.price),
      discountPrice: item.product.discountPrice !== null ? Number(item.product.discountPrice) : null,
    },
  }));
}

export const getWishlist = asyncHandler(async (req, res) => {
  const items = await serializeWishlist(req.user.id);
  res.json({ success: true, data: { items } });
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  if (!productId) {
    throw new AppError('Product ID is required.', 400);
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) {
    throw new AppError('Product not found.', 404);
  }

  const wishlist = await getOrCreateWishlist(req.user.id);
  await prisma.wishlistItem.upsert({
    where: {
      wishlistId_productId: { wishlistId: wishlist.id, productId },
    },
    update: {},
    create: { wishlistId: wishlist.id, productId },
  });

  const items = await serializeWishlist(req.user.id);
  res.status(201).json({
    success: true,
    message: 'Saved to wishlist.',
    data: { items },
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const wishlist = await getOrCreateWishlist(req.user.id);

  await prisma.wishlistItem.deleteMany({
    where: { wishlistId: wishlist.id, productId },
  });

  const items = await serializeWishlist(req.user.id);
  res.json({
    success: true,
    message: 'Removed from wishlist.',
    data: { items },
  });
});
