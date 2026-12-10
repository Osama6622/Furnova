import bcrypt from 'bcryptjs';
import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, phone } = req.body;
  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { firstName, lastName, phone: phone || null },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash },
  });

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await prisma.address.findMany({
    where: { userId: req.user.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });

  res.json({ success: true, data: { addresses } });
});

export const createAddress = asyncHandler(async (req, res) => {
  const data = req.body;
  const existingCount = await prisma.address.count({ where: { userId: req.user.id } });
  const shouldBeDefault = data.isDefault || existingCount === 0;

  if (shouldBeDefault) {
    await prisma.address.updateMany({
      where: { userId: req.user.id },
      data: { isDefault: false },
    });
  }

  const address = await prisma.address.create({
    data: {
      ...data,
      userId: req.user.id,
      isDefault: shouldBeDefault,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Address saved.',
    data: { address },
  });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.address.findFirst({ where: { id, userId: req.user.id } });
  if (!existing) {
    throw new AppError('Address not found.', 404);
  }

  if (req.body.isDefault) {
    await prisma.address.updateMany({
      where: { userId: req.user.id },
      data: { isDefault: false },
    });
  }

  const address = await prisma.address.update({
    where: { id },
    data: req.body,
  });

  res.json({
    success: true,
    message: 'Address updated.',
    data: { address },
  });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.address.findFirst({ where: { id, userId: req.user.id } });
  if (!existing) {
    throw new AppError('Address not found.', 404);
  }

  await prisma.address.delete({ where: { id } });
  res.json({ success: true, message: 'Address removed.' });
});
