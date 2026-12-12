import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';
import { saveImage } from '../services/storage.js';

function formatProduct(p) {
  return {
    ...p,
    price: Number(p.price),
    discountPrice: p.discountPrice !== null ? Number(p.discountPrice) : null,
  };
}

export const listProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    featured,
    bestSeller,
    newArrival,
    sort = 'newest',
    page = 1,
    limit = 12,
    includeInactive,
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const where = {};
  if (includeInactive !== 'true') {
    where.isActive = true;
  }

  if (search && search.trim()) {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
      { shortDesc: { contains: term, mode: 'insensitive' } },
      { nameAr: { contains: term, mode: 'insensitive' } },
      { shortDescAr: { contains: term, mode: 'insensitive' } },
      { descriptionAr: { contains: term, mode: 'insensitive' } },
      { category: { nameAr: { contains: term, mode: 'insensitive' } } },
      { material: { contains: term, mode: 'insensitive' } },
      { sku: { contains: term, mode: 'insensitive' } },
      { category: { name: { contains: term, mode: 'insensitive' } } },
      { brand: { name: { contains: term, mode: 'insensitive' } } },
    ];
  }

  if (category) {
    where.category = {
      OR: [{ slug: category }, { id: category }],
    };
  }

  if (brand) {
    where.brand = {
      OR: [{ slug: brand }, { id: brand }],
    };
  }

  if (minPrice !== undefined && minPrice !== '') {
    where.price = { ...(where.price || {}), gte: Number(minPrice) };
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    where.price = { ...(where.price || {}), lte: Number(maxPrice) };
  }
  if (minRating !== undefined && minRating !== '') {
    where.avgRating = { gte: Number(minRating) };
  }
  if (inStock === 'true') {
    where.stock = { gt: 0 };
  }
  if (featured === 'true') where.isFeatured = true;
  if (bestSeller === 'true') where.isBestSeller = true;
  if (newArrival === 'true') where.isNewArrival = true;

  let orderBy = { createdAt: 'desc' };
  switch (sort) {
    case 'price_asc':
      orderBy = { price: 'asc' };
      break;
    case 'price_desc':
      orderBy = { price: 'desc' };
      break;
    case 'popularity':
      orderBy = [{ soldCount: 'desc' }, { reviewCount: 'desc' }];
      break;
    case 'rating':
      orderBy = [{ avgRating: 'desc' }, { reviewCount: 'desc' }];
      break;
    case 'newest':
    default:
      orderBy = { createdAt: 'desc' };
      break;
  }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: limitNum,
      include: {
        category: { select: { id: true, name: true, nameAr: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      },
    }),
  ]);

  res.json({
    success: true,
    data: {
      products: products.map(formatProduct),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    },
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      brand: { select: { id: true, name: true, slug: true, country: true } },
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      reviews: {
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
        },
      },
    },
  });

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const related = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      isActive: true,
    },
    take: 4,
    orderBy: { soldCount: 'desc' },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      brand: { select: { id: true, name: true, slug: true } },
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
    },
  });

  res.json({
    success: true,
    data: {
      product: formatProduct(product),
      relatedProducts: related.map(formatProduct),
    },
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { images, ...fields } = req.body;
  const baseSlug = slugify(fields.name);
  const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const product = await prisma.product.create({
    data: {
      ...fields,
      slug,
      ...(images && images.length > 0
        ? {
            images: {
              create: images.map((img, idx) => ({
                url: img.url,
                altText: img.altText || fields.name,
                isPrimary: img.isPrimary ?? idx === 0,
                sortOrder: idx,
              })),
            },
          }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      brand: { select: { id: true, name: true, slug: true } },
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    data: { product: formatProduct(product) },
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { images, ...fields } = req.body;

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Product not found.', 404);
  }

  const product = await prisma.$transaction(async (tx) => {
    if (Array.isArray(images)) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      if (images.length > 0) {
        await tx.productImage.createMany({
          data: images.map((img, idx) => ({
            productId: id,
            url: img.url,
            altText: img.altText || fields.name || existing.name,
            isPrimary: img.isPrimary ?? idx === 0,
            sortOrder: idx,
          })),
        });
      }
    }

    return tx.product.update({
      where: { id },
      data: fields,
      include: {
        category: { select: { id: true, name: true, nameAr: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      },
    });
  });

  res.json({
    success: true,
    message: 'Product updated successfully.',
    data: { product: formatProduct(product) },
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Product not found.', 404);
  }

  const orderRefs = await prisma.orderItem.count({ where: { productId: id } });
  if (orderRefs > 0) {
    // Soft-deactivate products referenced by historical orders to preserve order integrity
    await prisma.product.update({
      where: { id },
      data: { isActive: false, stock: 0 },
    });
    return res.json({
      success: true,
      message: 'Product archived (referenced by existing orders) and hidden from storefront.',
    });
  }

  await prisma.product.delete({ where: { id } });
  res.json({
    success: true,
    message: 'Product deleted successfully.',
  });
});

export const uploadImages = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new AppError('Please select at least one image to upload.', 400);
  }

  const urls = [];
  for (const file of req.files) {
    urls.push(await saveImage(file));
  }
  res.status(201).json({
    success: true,
    message: 'Images uploaded successfully.',
    data: { urls },
  });
});
