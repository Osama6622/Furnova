import crypto from 'crypto';
import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getEffectivePrice,
  roundMoney,
  evaluateCoupon,
  calculateOrderTotals,
} from '../utils/pricing.js';
import { resolveCurrency, convertFromBase, formatInCurrency } from '../utils/currency.js';

function formatOrder(order) {
  return {
    ...order,
    exchangeRate: Number(order.exchangeRate ?? 1),
    subtotal: Number(order.subtotal),
    discountAmount: Number(order.discountAmount),
    shippingCost: Number(order.shippingCost),
    taxAmount: Number(order.taxAmount),
    totalAmount: Number(order.totalAmount),
    items: order.items?.map((i) => ({
      ...i,
      unitPrice: Number(i.unitPrice),
      lineTotal: Number(i.lineTotal),
    })),
    payment: order.payment
      ? { ...order.payment, amount: Number(order.payment.amount) }
      : null,
  };
}

export const createOrder = asyncHandler(async (req, res) => {
  const {
    shippingName,
    shippingEmail,
    shippingPhone,
    shippingStreet,
    shippingCity,
    shippingState,
    shippingPostalCode,
    shippingCountry,
    shippingMethod,
    paymentMethod,
    couponCode,
    notes,
    cardDetails,
    currency: currencyCode,
  } = req.body;

  // Rate comes from the database, never from the client.
  const currency = await resolveCurrency(currencyCode || req.headers['x-currency']);

  // Validate simulated card details if MOCK_CARD is selected
  let cardLast4 = null;
  if (paymentMethod === 'MOCK_CARD') {
    const rawNum = (cardDetails?.cardNumber || '').replace(/\s+/g, '');
    if (rawNum.length < 12) {
      throw new AppError('Please provide valid card details for simulated online payment.', 400);
    }
    cardLast4 = rawNum.slice(-4);
  }

  const order = await prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { userId: req.user.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new AppError('Your shopping cart is empty.', 400);
    }

    // Verify stock and compute authoritative prices from database
    let subtotal = 0;
    const orderItemsData = [];

    for (const cartItem of cart.items) {
      const product = cartItem.product;
      if (!product.isActive) {
        throw new AppError(`"${product.name}" is no longer available.`, 400);
      }
      if (product.stock < cartItem.quantity) {
        throw new AppError(
          `Insufficient stock for "${product.name}". Only ${product.stock} remaining.`,
          400
        );
      }

      const unitPrice = getEffectivePrice(product);
      const lineTotal = roundMoney(unitPrice * cartItem.quantity);
      subtotal += lineTotal;

      orderItemsData.push({
        productId: product.id,
        productName: product.name,
        productImage: product.images[0]?.url || null,
        unitPrice,
        quantity: cartItem.quantity,
        selectedColor: cartItem.selectedColor || null,
        selectedSize: cartItem.selectedSize || null,
        lineTotal,
      });
    }

    // Apply coupon if provided (authoritative server check)
    let couponRecord = null;
    let discountAmount = 0;
    if (couponCode && couponCode.trim()) {
      couponRecord = await tx.coupon.findUnique({
        where: { code: couponCode.trim().toUpperCase() },
      });
      discountAmount = evaluateCoupon(couponRecord, subtotal, (v) => formatInCurrency(v, currency));
    }

    const totals = calculateOrderTotals({
      subtotal,
      discountAmount,
      shippingMethod,
    });

    // Decrement stock & update soldCount atomically
    for (const item of orderItemsData) {
      const updated = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: {
          stock: { decrement: item.quantity },
          soldCount: { increment: item.quantity },
        },
      });
      if (updated.count === 0) {
        throw new AppError(`"${item.productName}" just went out of stock.`, 409);
      }
    }

    // Increment coupon usage
    if (couponRecord) {
      await tx.coupon.update({
        where: { id: couponRecord.id },
        data: { usedCount: { increment: 1 } },
      });
    }

    const isMockPaid = paymentMethod === 'MOCK_CARD';
    const isPaymob = paymentMethod === 'PAYMOB';
    const orderNumber = `FRN-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const createdOrder = await tx.order.create({
      data: {
        orderNumber,
        userId: req.user.id,
        status: isMockPaid ? 'CONFIRMED' : 'PENDING',
        paymentStatus: isMockPaid ? 'PAID' : 'PENDING',
        paymentMethod,
        shippingMethod,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        shippingCost: totals.shippingCost,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        currency: currency.code,
        exchangeRate: currency.rate,
        couponId: couponRecord?.id || null,
        couponCode: couponRecord?.code || null,
        shippingName,
        shippingEmail,
        shippingPhone,
        shippingStreet,
        shippingCity,
        shippingState,
        shippingPostalCode,
        shippingCountry,
        notes: notes || null,
        items: { create: orderItemsData },
        payment: {
          create: {
            method: paymentMethod,
            status: isMockPaid ? 'PAID' : 'PENDING',
            amount: totals.totalAmount,
            transactionId: isMockPaid
              ? `SIM_PAY_${Date.now()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`
              : null,
            cardLast4,
            paidAt: isMockPaid ? new Date() : null,
            metadata: {
              simulated: !isPaymob && isMockPaid,
              provider: isPaymob
                ? 'Paymob'
                : isMockPaid
                  ? 'Furnova Simulated Gateway'
                  : 'Cash on Delivery',
              chargedCurrency: currency.code,
              chargedAmount: convertFromBase(totals.totalAmount, currency),
              exchangeRate: currency.rate,
            },
          },
        },
      },
      include: {
        items: true,
        payment: true,
      },
    });

    // Clear user's cart
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

    return createdOrder;
  });

  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    data: { order: formatOrder(order) },
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      items: true,
      payment: true,
    },
  });

  res.json({
    success: true,
    data: { orders: orders.map(formatOrder) },
  });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id }, { orderNumber: id }],
    },
    include: {
      items: true,
      payment: true,
      user: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
  });

  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('You do not have access to this order.', 403);
  }

  res.json({
    success: true,
    data: { order: formatOrder(order) },
  });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const order = await prisma.order.findFirst({
    where: { id, userId: req.user.id },
    include: { items: true },
  });

  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
    throw new AppError('Only pending or confirmed orders can be cancelled.', 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity }, soldCount: { decrement: item.quantity } },
      });
    }
    return tx.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        paymentStatus: order.paymentStatus === 'PAID' ? 'REFUNDED' : order.paymentStatus,
      },
      include: { items: true, payment: true },
    });
  });

  res.json({
    success: true,
    message: 'Order cancelled and stock restored.',
    data: { order: formatOrder(updated) },
  });
});
