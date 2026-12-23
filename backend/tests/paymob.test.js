import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import {
  buildUnifiedCheckoutUrl,
  computePaymobHmac,
  verifyPaymobHmac,
} from '../src/services/paymob.service.js';

const sampleTx = {
  amount_cents: 150000,
  created_at: '2026-12-22T12:00:00.000000',
  currency: 'EGP',
  error_occured: false,
  has_parent_transaction: false,
  id: 987654321,
  integration_id: 123456,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 445566, merchant_order_id: 'FRN-2026-ABC123' },
  owner: 7788,
  pending: false,
  source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
  success: true,
};

beforeEach(() => {
  env.paymobHmacSecret = 'test-hmac-secret-12345';
});

describe('paymob.service', () => {
  it('computes and verifies Paymob HMAC-SHA512 over the 20 ordered fields', () => {
    const sig = computePaymobHmac(sampleTx, 'test-hmac-secret-12345');
    expect(sig).toHaveLength(128);
    expect(verifyPaymobHmac(sampleTx, sig, 'test-hmac-secret-12345')).toBe(true);
    expect(verifyPaymobHmac(sampleTx, sig.toUpperCase(), 'test-hmac-secret-12345')).toBe(true);

    // Tampered amount must fail verification
    const tampered = { ...sampleTx, amount_cents: 100 };
    expect(verifyPaymobHmac(tampered, sig, 'test-hmac-secret-12345')).toBe(false);

    // Wrong length or missing signature must fail safely
    expect(verifyPaymobHmac(sampleTx, 'short', 'test-hmac-secret-12345')).toBe(false);
    expect(verifyPaymobHmac(sampleTx, '', 'test-hmac-secret-12345')).toBe(false);
  });

  it('builds regional Unified Checkout URLs cleanly', () => {
    const url = buildUnifiedCheckoutUrl({
      baseUrl: 'https://ksa.paymob.com/',
      publicKey: 'sau_pk_test_abc',
      clientSecret: 'sau_csk_test_xyz',
    });
    expect(url).toBe(
      'https://ksa.paymob.com/unifiedcheckout/?publicKey=sau_pk_test_abc&clientSecret=sau_csk_test_xyz'
    );
  });
});

describe('Paymob API routes', () => {
  it('returns public payment config without exposing secrets', async () => {
    const res = await request(app).get('/api/payments/config');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.paymob).toMatchObject({
      supportedCurrencies: ['EGP', 'SAR', 'USD'],
      mode: 'unified-checkout',
    });
    expect(res.body.data.paymob.secretKey).toBeUndefined();
    expect(res.body.data.paymob.hmacSecret).toBeUndefined();
  });

  it('rejects webhooks with missing or invalid HMAC signatures', async () => {
    const res = await request(app)
      .post('/api/payments/paymob/webhook?hmac=invalid')
      .send({ obj: sampleTx });
    expect(res.status).toBe(401);
  });

  it('requires authentication to create a Paymob payment intention', async () => {
    const res = await request(app)
      .post('/api/payments/paymob/intention')
      .send({ orderId: 'ord-1' });
    expect(res.status).toBe(401);
  });
});
