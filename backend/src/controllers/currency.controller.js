import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const format = (c) => ({ ...c, rate: Number(c.rate) });

export const listCurrencies = asyncHandler(async (req, res) => {
  const includeInactive = req.query.all === 'true' && req.user?.role === 'ADMIN';
  const currencies = await prisma.currency.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
  });
  res.json({ success: true, data: { currencies: currencies.map(format) } });
});

export const updateCurrency = asyncHandler(async (req, res) => {
  const code = req.params.code.toUpperCase();
  const existing = await prisma.currency.findUnique({ where: { code } });
  if (!existing) {
    throw new AppError('Currency not found.', 404);
  }

  const data = { ...req.body };
  if (existing.isBase) {
    // The base currency must always stay active with a rate of exactly 1.
    if (data.rate !== undefined && Number(data.rate) !== 1) {
      throw new AppError('The base currency rate must stay at 1.', 400);
    }
    if (data.isActive === false) {
      throw new AppError('The base currency cannot be disabled.', 400);
    }
  }

  const currency = await prisma.currency.update({ where: { code }, data });
  res.json({
    success: true,
    message: 'Currency updated successfully.',
    data: { currency: format(currency) },
  });
});
