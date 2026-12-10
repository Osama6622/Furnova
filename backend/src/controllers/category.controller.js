import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';

export const listCategories = asyncHandler(async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      _count: {
        select: {
          products: { where: { isActive: true } },
        },
      },
    },
  });

  res.json({
    success: true,
    data: {
      categories: categories.map((c) => ({
        ...c,
        productCount: c._count.products,
      })),
    },
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, imageUrl, sortOrder, nameAr, descriptionAr } = req.body;
  const slug = slugify(name);

  const category = await prisma.category.create({
    data: {
      name,
      slug,
      nameAr: nameAr || null,
      descriptionAr: descriptionAr || null,
      description: description || null,
      imageUrl: imageUrl || null,
      sortOrder: sortOrder ?? 0,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    data: { category },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Category not found.', 404);
  }

  const updateData = { ...req.body };
  if (req.body.name && req.body.name !== existing.name) {
    updateData.slug = slugify(req.body.name);
  }

  const category = await prisma.category.update({
    where: { id },
    data: updateData,
  });

  res.json({
    success: true,
    message: 'Category updated successfully.',
    data: { category },
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!existing) {
    throw new AppError('Category not found.', 404);
  }
  if (existing._count.products > 0) {
    throw new AppError(
      'Cannot delete a category that still has products assigned. Reassign or remove its products first.',
      400
    );
  }

  await prisma.category.delete({ where: { id } });
  res.json({ success: true, message: 'Category deleted successfully.' });
});
