import prisma from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createPaymobIntention,
  getPublicPaymentConfig,
  verifyPaymobHmac,
} from '../services/paymob.service.js';

export const getPaymentConfig = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    data: getPublicPaymentConfig(),
  });
});

export const initiatePaymobPayment = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!orderId) {
    throw new AppError('Order ID is required.', 400);
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: req.user.id },
    include: { items: true, payment: true },
  });

  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  if (order.paymentMethod !== 'PAYMOB') {
    throw new AppError('This order is not set to pay with Paymob.', 400);
  }
  if (order.paymentStatus === 'PAID') {
    throw new AppError('This order has already been paid.', 400);
  }
  if (order.status === 'CANCELLED') {
    throw new AppError('Cannot pay for a cancelled order.', 400);
  }

  const requestOrigin = String(req.headers.origin || '').replace(/\/$/, '');
  const frontendBase = env.frontendUrls.includes(requestOrigin)
    ? requestOrigin
    : env.frontendUrl;

  const redirectionUrl = `${frontendBase}/order-confirmation/${order.id}?paymob=return`;
  const notificationUrl = env.backendPublicUrl
    ? `${env.backendPublicUrl}/api/payments/paymob/webhook`
    : undefined;

  const intention = await createPaymobIntention({
    order,
    currency: { code: order.currency, rate: Number(order.exchangeRate || 1) },
    redirectionUrl,
    notificationUrl,
  });

  if (order.payment) {
    const existingMeta =
      order.payment.metadata && typeof order.payment.metadata === 'object'
        ? order.payment.metadata
        : {};
    await prisma.payment.update({
      where: { id: order.payment.id },
      data: {
        metadata: {
          ...existingMeta,
          provider: 'Paymob',
          simulated: false,
          intentionId: intention.intentionId,
          chargedCurrency: intention.currency,
          chargedAmount: intention.chargedAmount,
          amountCents: intention.amountCents,
        },
      },
    });
  }

  res.json({
    success: true,
    data: {
      checkoutUrl: intention.checkoutUrl,
      intentionId: intention.intentionId,
      currency: intention.currency,
      amountCents: intention.amountCents,
    },
  });
});

export const handlePaymobWebhook = asyncHandler(async (req, res) => {
  const obj = req.body?.obj;
  if (!obj || typeof obj !== 'object') {
    throw new AppError('Invalid Paymob webhook payload.', 400);
  }

  if (env.paymobHmacSecret) {
    const isValid = verifyPaymobHmac(obj, req.query?.hmac, env.paymobHmacSecret);
    if (!isValid) {
      throw new AppError('Invalid Paymob HMAC signature.', 401);
    }
  } else if (env.isProduction) {
    throw new AppError('PAYMOB_HMAC_SECRET is not configured.', 503);
  }

  const orderNumber =
    obj.order?.merchant_order_id ||
    obj.special_reference ||
    obj.payment_key_claims?.extra?.orderNumber ||
    obj.extras?.orderNumber ||
    null;

  const orderId =
    obj.payment_key_claims?.extra?.orderId || obj.extras?.orderId || null;

  const order = await prisma.order.findFirst({
    where: orderId
      ? { OR: [{ id: orderId }, ...(orderNumber ? [{ orderNumber }] : [])] }
      : { orderNumber: String(orderNumber || '') },
    include: { payment: true },
  });

  if (!order) {
    return res.json({ success: true, received: true, matched: false });
  }

  const isSuccess = obj.success === true || obj.success === 'true';
  const isPending = obj.pending === true || obj.pending === 'true';
  const isRefunded = obj.is_refunded === true || obj.is_refunded === 'true';
  const isVoided = obj.is_voided === true || obj.is_voided === 'true';
  const transactionId = obj.id !== undefined ? String(obj.id) : null;
  const pan = String(obj.source_data?.pan || '');
  const cardLast4 = pan.length >= 4 ? pan.slice(-4) : null;
  const existingMeta =
    order.payment?.metadata && typeof order.payment.metadata === 'object'
      ? order.payment.metadata
      : {};

  // Idempotent guard: never downgrade an already-PAID order on a duplicate success webhook.
  if (order.paymentStatus === 'PAID' && isSuccess && !isRefunded && !isVoided) {
    return res.json({ success: true, received: true, idempotent: true });
  }

  let nextPaymentStatus = order.paymentStatus;
  let nextOrderStatus = order.status;
  let paidAt = order.payment?.paidAt || null;

  if (isRefunded || isVoided) {
    nextPaymentStatus = 'REFUNDED';
  } else if (isSuccess && !isPending) {
    nextPaymentStatus = 'PAID';
    if (order.status === 'PENDING') {
      nextOrderStatus = 'CONFIRMED';
    }
    paidAt = paidAt || new Date();
  } else if (!isPending && !isSuccess) {
    nextPaymentStatus = 'FAILED';
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
      },
    });

    if (order.payment) {
      await tx.payment.update({
        where: { id: order.payment.id },
        data: {
          status: nextPaymentStatus,
          transactionId: transactionId || order.payment.transactionId,
          cardLast4: cardLast4 || order.payment.cardLast4,
          paidAt,
          metadata: {
            ...existingMeta,
            provider: 'Paymob',
            simulated: false,
            paymobOrderId: obj.order?.id || null,
            paymentType: obj.source_data?.type || null,
            paymentSubType: obj.source_data?.sub_type || null,
            lastWebhookAt: new Date().toISOString(),
          },
        },
      });
    }
  });

  res.json({ success: true, received: true, status: nextPaymentStatus });
});
