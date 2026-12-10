import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function syncProductRating(productId) {
  const agg = await prisma.review.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: { rating: true },
  });

  await prisma.product.update({
    where: { id: productId },
    data: {
      avgRating: Number((agg._avg.rating || 0).toFixed(1)),
      reviewCount: agg._count.rating,
    },
  });
}

export const getProductReviews = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await prisma.product.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    select: { id: true, avgRating: true, reviewCount: true },
  });

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const reviews = await prisma.review.findMany({
    where: { productId: product.id },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  res.json({
    success: true,
    data: {
      avgRating: product.avgRating,
      reviewCount: product.reviewCount,
      reviews,
    },
  });
});

export const createProductReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, title, comment } = req.body;

  const product = await prisma.product.findFirst({
    where: { OR: [{ id }, { slug: id }] },
  });
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const hasPurchased = await prisma.orderItem.findFirst({
    where: {
      productId: product.id,
      order: { userId: req.user.id, status: { not: 'CANCELLED' } },
    },
  });

  const review = await prisma.review.upsert({
    where: {
      userId_productId: {
        userId: req.user.id,
        productId: product.id,
      },
    },
    update: {
      rating,
      title: title || null,
      comment,
      isVerified: Boolean(hasPurchased),
    },
    create: {
      userId: req.user.id,
      productId: product.id,
      rating,
      title: title || null,
      comment,
      isVerified: Boolean(hasPurchased),
    },
    include: {
      user: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  await syncProductRating(product.id);

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully.',
    data: { review },
  });
});
