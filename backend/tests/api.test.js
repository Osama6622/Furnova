import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { calculateOrderTotals, evaluateCoupon, getEffectivePrice } from '../src/utils/pricing.js';

const stamp = Date.now();
const email = `test.${stamp}@example.com`;
const password = 'TestPass@123';
let token;
let admin;
let product;

const auth = (t) => ({ Authorization: `Bearer ${t}` });

beforeAll(async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@furnova.com', password: 'Admin@123456' });
  admin = res.body.data?.token;
  product = await prisma.product.findFirst({ where: { isActive: true, stock: { gte: 5 }, discountPrice: null } });
});

afterAll(async () => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    await prisma.order.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
  }
  await prisma.coupon.update({ where: { code: 'WELCOME10' }, data: { usedCount: { decrement: 1 } } }).catch(() => {});
  await prisma.$disconnect();
});

describe('Authentication', () => {
  it('registers a new customer', async () => {
    const res = await request(app).post('/api/auth/register').send({ email, password, firstName: 'Test', lastName: 'User' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('CUSTOMER');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    token = res.body.data.token;
  });

  it('rejects duplicate registration', async () => {
    const res = await request(app).post('/api/auth/register').send({ email, password, firstName: 'T', lastName: 'U' });
    expect(res.status).toBe(409);
  });

  it('validates input', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'bad', password: '1' });
    expect(res.status).toBe(400);
  });

  it('logs in and rejects a wrong password', async () => {
    expect((await request(app).post('/api/auth/login').send({ email, password })).status).toBe(200);
    expect((await request(app).post('/api/auth/login').send({ email, password: 'wrong-pass' })).status).toBe(401);
  });

  it('returns the current user and blocks anonymous access', async () => {
    const me = await request(app).get('/api/auth/me').set(auth(token));
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(email);
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });
});

describe('Products API', () => {
  it('lists with pagination', async () => {
    const res = await request(app).get('/api/products?limit=5');
    expect(res.status).toBe(200);
    expect(res.body.data.products.length).toBeLessThanOrEqual(5);
    expect(res.body.data.pagination.total).toBeGreaterThanOrEqual(40);
  });

  it('filters by category, price and sorts ascending', async () => {
    const res = await request(app).get('/api/products?category=lighting&maxPrice=400&sort=price_asc');
    expect(res.status).toBe(200);
    const prices = res.body.data.products.map((p) => p.price);
    expect(prices.every((p) => p <= 400)).toBe(true);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    expect(res.body.data.products.every((p) => p.category.slug === 'lighting')).toBe(true);
  });

  it('searches by text (English and Arabic)', async () => {
    const res = await request(app).get('/api/products?search=walnut');
    expect(res.body.data.products.length).toBeGreaterThan(0);

    const ar = await request(app).get(`/api/products?search=${encodeURIComponent('كنبة')}`);
    expect(ar.status).toBe(200);
    expect(ar.body.data.products.length).toBeGreaterThan(0);
    expect(ar.body.data.products[0].nameAr).toBeTruthy();
  });

  it('translates error messages when Accept-Language: ar is sent', async () => {
    const res = await request(app)
      .post('/api/coupons/validate')
      .set('Accept-Language', 'ar')
      .send({ code: 'EXPIRED10', subtotal: 500 });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('انتهت صلاحية هذه القسيمة.');
  });

  it('returns product details with related items and 404s unknown', async () => {
    const res = await request(app).get(`/api/products/${product.slug}`);
    expect(res.status).toBe(200);
    expect(res.body.data.product.id).toBe(product.id);
    expect((await request(app).get('/api/products/nope-nope')).status).toBe(404);
  });
});

describe('Admin authorization', () => {
  it('blocks anonymous and customer access to admin routes', async () => {
    expect((await request(app).get('/api/admin/dashboard')).status).toBe(401);
    expect((await request(app).get('/api/admin/dashboard').set(auth(token))).status).toBe(403);
    expect((await request(app).post('/api/products').set(auth(token)).send({})).status).toBe(403);
    expect((await request(app).post('/api/categories').set(auth(token)).send({ name: 'X Cat' })).status).toBe(403);
  });

  it('allows admin to read dashboard stats', async () => {
    const res = await request(app).get('/api/admin/dashboard').set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body.data.overview.totalProducts).toBeGreaterThan(0);
  });
});

describe('Coupons', () => {
  it('validates a good coupon with server-side discount', async () => {
    const res = await request(app).post('/api/coupons/validate').send({ code: 'save50', subtotal: 500 });
    expect(res.status).toBe(200);
    expect(res.body.data.discountAmount).toBe(50);
  });

  it('rejects expired, unknown and below-minimum coupons', async () => {
    expect((await request(app).post('/api/coupons/validate').send({ code: 'EXPIRED10', subtotal: 500 })).status).toBe(400);
    expect((await request(app).post('/api/coupons/validate').send({ code: 'NOPE', subtotal: 500 })).status).toBe(404);
    expect((await request(app).post('/api/coupons/validate').send({ code: 'SAVE50', subtotal: 100 })).status).toBe(400);
  });
});

describe('Currencies', () => {
  it('lists active currencies publicly', async () => {
    const res = await request(app).get('/api/currencies');
    expect(res.status).toBe(200);
    const codes = res.body.data.currencies.map((c) => c.code);
    expect(codes).toEqual(expect.arrayContaining(['USD', 'EGP', 'SAR']));
    expect(res.body.data.currencies.find((c) => c.code === 'SAR').rate).toBe(3.75);
  });

  it('only lets admins change rates, and protects the base currency', async () => {
    expect((await request(app).put('/api/currencies/EGP').set(auth(token)).send({ rate: 1 })).status).toBe(403);
    expect((await request(app).put('/api/currencies/USD').set(auth(admin)).send({ rate: 2 })).status).toBe(400);
    expect((await request(app).put('/api/currencies/USD').set(auth(admin)).send({ isActive: false })).status).toBe(400);
    expect((await request(app).put('/api/currencies/EGP').set(auth(admin)).send({ rate: -5 })).status).toBe(400);
    const ok = await request(app).put('/api/currencies/EGP').set(auth(admin)).send({ rate: 50 });
    expect(ok.status).toBe(200);
    expect(ok.body.data.currency.rate).toBe(50);
  });

  it('formats coupon minimums in the shopper currency', async () => {
    const res = await request(app).post('/api/coupons/validate').set('X-Currency', 'EGP').send({ code: 'SAVE50', subtotal: 100 });
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('EGP');
    expect(res.body.message).toContain('20,000.00'); // $400 × 50
  });
});

describe('Cart and orders', () => {
  let cartItemId;
  const shipping = {
    shippingName: 'Test User', shippingEmail: email, shippingPhone: '5551234567', shippingStreet: '1 Test St',
    shippingCity: 'Testville', shippingState: 'CA', shippingPostalCode: '90001', shippingCountry: 'United States',
  };

  it('requires authentication for the cart', async () => {
    expect((await request(app).get('/api/cart')).status).toBe(401);
  });

  it('adds, updates and removes cart items', async () => {
    let res = await request(app).post('/api/cart/items').set(auth(token)).send({ productId: product.id, quantity: 2 });
    expect(res.status).toBe(201);
    expect(res.body.data.cart.itemCount).toBe(2);
    expect(res.body.data.cart.subtotal).toBeCloseTo(Number(product.price) * 2, 2);
    cartItemId = res.body.data.cart.items[0].id;

    res = await request(app).put(`/api/cart/items/${cartItemId}`).set(auth(token)).send({ quantity: 3 });
    expect(res.body.data.cart.itemCount).toBe(3);

    res = await request(app).put(`/api/cart/items/${cartItemId}`).set(auth(token)).send({ quantity: 9999 });
    expect(res.status).toBe(400);

    res = await request(app).delete(`/api/cart/items/${cartItemId}`).set(auth(token));
    expect(res.body.data.cart.items).toHaveLength(0);
  });

  it('merges a guest cart', async () => {
    const res = await request(app).post('/api/cart/merge').set(auth(token)).send({ items: [{ productId: product.id, quantity: 1 }] });
    expect(res.status).toBe(200);
    expect(res.body.data.cart.itemCount).toBe(1);
    await request(app).delete('/api/cart').set(auth(token));
  });

  it('rejects an order with an empty cart', async () => {
    const res = await request(app).post('/api/orders').set(auth(token)).send({ ...shipping, paymentMethod: 'COD' });
    expect(res.status).toBe(400);
  });

  it('creates an order with server-side totals, decrements stock and clears the cart', async () => {
    const before = await prisma.product.findUnique({ where: { id: product.id } });
    await request(app).post('/api/cart/items').set(auth(token)).send({ productId: product.id, quantity: 2 });

    const res = await request(app).post('/api/orders').set(auth(token)).send({
      ...shipping, paymentMethod: 'MOCK_CARD', shippingMethod: 'EXPRESS', couponCode: 'WELCOME10',
      cardDetails: { cardholderName: 'Test User', cardNumber: '4242424242424242', expiry: '12/30', cvc: '123' },
      // tamper attempt: client-supplied totals must be ignored
      totalAmount: 1, subtotal: 1,
    });
    expect(res.status).toBe(201);
    const order = res.body.data.order;

    const expected = calculateOrderTotals({
      subtotal: Number(product.price) * 2,
      discountAmount: evaluateCoupon({ isActive: true, discountType: 'PERCENTAGE', discountValue: 10, minOrderAmount: 200, maxDiscount: 350, usageLimit: null, usedCount: 0, expiresAt: null }, Number(product.price) * 2),
      shippingMethod: 'EXPRESS',
    });
    expect(order.totalAmount).toBe(expected.totalAmount);
    expect(order.paymentStatus).toBe('PAID');
    expect(order.payment.cardLast4).toBe('4242');

    const after = await prisma.product.findUnique({ where: { id: product.id } });
    expect(after.stock).toBe(before.stock - 2);
    expect(after.soldCount).toBe(before.soldCount + 2);

    const cart = await request(app).get('/api/cart').set(auth(token));
    expect(cart.body.data.cart.items).toHaveLength(0);

    const list = await request(app).get('/api/orders').set(auth(token));
    expect(list.body.data.orders).toHaveLength(1);

    // cancelling restores stock
    const cancel = await request(app).put(`/api/orders/${order.id}/cancel`).set(auth(token));
    expect(cancel.status).toBe(200);
    const restored = await prisma.product.findUnique({ where: { id: product.id } });
    expect(restored.stock).toBe(before.stock);
  });

  it('saves the currency and server-side exchange rate on the order', async () => {
    await request(app).post('/api/cart/items').set(auth(token)).send({ productId: product.id, quantity: 1 });
    const res = await request(app).post('/api/orders').set(auth(token)).send({ ...shipping, paymentMethod: 'COD', currency: 'SAR' });
    expect(res.status).toBe(201);
    const order = res.body.data.order;
    expect(order.currency).toBe('SAR');
    expect(order.exchangeRate).toBe(3.75);
    // Amounts stay in the base currency (USD); the rate is a snapshot for display/charging.
    expect(order.subtotal).toBeCloseTo(Number(product.price), 2);
    expect(order.payment.metadata.chargedCurrency).toBe('SAR');
    expect(order.payment.metadata.chargedAmount).toBeCloseTo(order.totalAmount * 3.75, 2);
    await request(app).put(`/api/orders/${order.id}/cancel`).set(auth(token));
  });

  it('falls back to USD for an unknown currency code', async () => {
    await request(app).post('/api/cart/items').set(auth(token)).send({ productId: product.id, quantity: 1 });
    const res = await request(app).post('/api/orders').set(auth(token)).send({ ...shipping, paymentMethod: 'COD', currency: 'XYZ' });
    expect(res.status).toBe(201);
    expect(res.body.data.order.currency).toBe('USD');
    expect(res.body.data.order.exchangeRate).toBe(1);
    await request(app).put(`/api/orders/${res.body.data.order.id}/cancel`).set(auth(token));
  });

  it('prevents ordering more than available stock', async () => {
    const cart = await prisma.cart.findUnique({ where: { userId: (await request(app).get('/api/auth/me').set(auth(token))).body.data.user.id } });
    await prisma.cartItem.create({ data: { cartId: cart.id, productId: product.id, quantity: product.stock + 5 } });
    const res = await request(app).post('/api/orders').set(auth(token)).send({ ...shipping, paymentMethod: 'COD' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/stock/i);
  });
});

describe('Pricing utilities', () => {
  it('uses the discount price when valid', () => {
    expect(getEffectivePrice({ price: 100, discountPrice: 80 })).toBe(80);
    expect(getEffectivePrice({ price: 100, discountPrice: null })).toBe(100);
    expect(getEffectivePrice({ price: 100, discountPrice: 120 })).toBe(100);
  });

  it('applies free standard shipping over the threshold', () => {
    expect(calculateOrderTotals({ subtotal: 1200, shippingMethod: 'STANDARD' }).shippingCost).toBe(0);
    expect(calculateOrderTotals({ subtotal: 500, shippingMethod: 'STANDARD' }).shippingCost).toBe(49);
  });
});
