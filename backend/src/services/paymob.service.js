import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { convertFromBase } from '../utils/currency.js';

export function isPaymobConfigured() {
  return Boolean(
    env.paymobSecretKey && env.paymobPublicKey && env.paymobIntegrationIds.length > 0
  );
}

export function getPublicPaymentConfig() {
  return {
    paymob: {
      enabled: isPaymobConfigured(),
      supportedCurrencies: ['EGP', 'SAR', 'USD'],
      defaultCurrency: env.paymobDefaultCurrency,
      mode: 'unified-checkout',
    },
  };
}

function toPaymobString(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  return String(val);
}

/**
 * Computes Paymob's HMAC-SHA512 signature over the exact 20 transaction fields
 * required by Paymob transaction callbacks (Intention API v1 & Accept callbacks).
 */
export function computePaymobHmac(obj, hmacSecret = env.paymobHmacSecret) {
  if (!obj || typeof obj !== 'object' || !hmacSecret) return '';

  const fields = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    obj.order?.id,
    obj.owner,
    obj.pending,
    obj.source_data?.pan,
    obj.source_data?.sub_type,
    obj.source_data?.type,
    obj.success,
  ];

  const concatenated = fields.map(toPaymobString).join('');
  return crypto.createHmac('sha512', hmacSecret).update(concatenated).digest('hex');
}

export function verifyPaymobHmac(obj, receivedHmac, hmacSecret = env.paymobHmacSecret) {
  if (!receivedHmac || !hmacSecret) return false;
  const expected = computePaymobHmac(obj, hmacSecret);
  if (!expected) return false;

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(receivedHmac).trim().toLowerCase(), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export function buildUnifiedCheckoutUrl({ baseUrl, publicKey, clientSecret }) {
  const cleanBase = String(baseUrl || env.paymobBaseUrl).replace(/\/$/, '');
  return `${cleanBase}/unifiedcheckout/?publicKey=${encodeURIComponent(publicKey)}&clientSecret=${encodeURIComponent(clientSecret)}`;
}

function splitName(fullName = '') {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || 'Customer',
    lastName: parts.slice(1).join(' ') || 'Furnova',
  };
}

function countryToIso2(country = '', currencyCode = 'EGP') {
  const c = String(country).trim().toLowerCase();
  if (c.includes('egypt') || c === 'eg' || c.includes('مصر')) return 'EG';
  if (c.includes('saudi') || c === 'sa' || c.includes('ksa') || c.includes('السعود')) return 'SA';
  if (c.includes('emirates') || c === 'uae' || c === 'ae') return 'AE';
  if (c.includes('united states') || c === 'usa' || c === 'us') return 'US';
  if (currencyCode === 'SAR') return 'SA';
  if (currencyCode === 'EGP') return 'EG';
  return 'EG';
}

export async function createPaymobIntention({
  order,
  currency,
  redirectionUrl,
  notificationUrl,
}) {
  if (!isPaymobConfigured()) {
    throw new AppError(
      'Paymob is not configured on this server yet. Please set PAYMOB_SECRET_KEY, PAYMOB_PUBLIC_KEY, and PAYMOB_INTEGRATION_IDS.',
      503
    );
  }

  const currencyCode = String(currency?.code || order.currency || env.paymobDefaultCurrency)
    .trim()
    .toUpperCase();
  const chargedAmount = convertFromBase(order.totalAmount, {
    code: currencyCode,
    rate: Number(order.exchangeRate || currency?.rate || 1),
  });
  const amountCents = Math.round(chargedAmount * 100);
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    throw new AppError('Order total must be greater than zero to start payment.', 400);
  }

  const { firstName, lastName } = splitName(order.shippingName);
  const countryCode = countryToIso2(order.shippingCountry, currencyCode);

  const payload = {
    amount: amountCents,
    currency: currencyCode,
    payment_methods: env.paymobIntegrationIds,
    items: [
      {
        name: `Furnova Order ${order.orderNumber}`,
        amount: amountCents,
        description: `${order.items?.length || 1} item(s) — incl. shipping & tax`,
        quantity: 1,
      },
    ],
    billing_data: {
      apartment: 'NA',
      first_name: firstName,
      last_name: lastName,
      street: order.shippingStreet || 'NA',
      building: 'NA',
      phone_number: order.shippingPhone || '+201000000000',
      city: order.shippingCity || 'Cairo',
      country: countryCode,
      email: order.shippingEmail,
      floor: 'NA',
      state: order.shippingState || order.shippingCity || 'NA',
    },
    customer: {
      first_name: firstName,
      last_name: lastName,
      email: order.shippingEmail,
    },
    special_reference: order.orderNumber,
    extras: {
      orderId: order.id,
      orderNumber: order.orderNumber,
    },
    redirection_url: redirectionUrl,
    ...(notificationUrl ? { notification_url: notificationUrl } : {}),
  };

  let response;
  let data;
  try {
    response = await fetch(`${env.paymobBaseUrl}/v1/intention/`, {
      method: 'POST',
      headers: {
        Authorization: `Token ${env.paymobSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    data = await response.json().catch(() => ({}));
  } catch (err) {
    throw new AppError(`Could not reach Paymob gateway: ${err.message}`, 502);
  }

  if (!response.ok || !data?.client_secret) {
    const detail = data?.detail || data?.message || 'Failed to initialize Paymob payment.';
    throw new AppError(String(detail), 502);
  }

  const checkoutUrl = buildUnifiedCheckoutUrl({
    baseUrl: env.paymobBaseUrl,
    publicKey: env.paymobPublicKey,
    clientSecret: data.client_secret,
  });

  return {
    intentionId: data.id || null,
    clientSecret: data.client_secret,
    checkoutUrl,
    amountCents,
    chargedAmount,
    currency: currencyCode,
  };
}
