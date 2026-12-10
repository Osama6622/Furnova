import prisma from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body;

  await prisma.newsletterSubscription.upsert({
    where: { email },
    update: { isActive: true },
    create: { email },
  });

  res.status(201).json({
    success: true,
    message: 'Welcome to Furnova! You are subscribed to our design journal and exclusive offers.',
  });
});
