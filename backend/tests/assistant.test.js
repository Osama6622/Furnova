import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { parseShopperQuery } from '../src/services/assistant.service.js';

afterAll(async () => {
  await prisma.$disconnect();
});

describe('parseShopperQuery', () => {
  it('extracts category, material and USD budget', () => {
    const parsed = parseShopperQuery('Show me walnut tables under $1500', 'USD');
    expect(parsed.categorySlug).toBe('tables');
    expect(parsed.material).toBe('walnut');
    expect(parsed.budgetAmount).toBe(1500);
    expect(parsed.budgetCurrencyCode).toBe('USD');
    expect(parsed.isBundleRequest).toBe(false);
  });

  it('extracts English room bundle intent and SAR currency', () => {
    const parsed = parseShopperQuery('Furnish my living room under 20000 SAR', 'SAR');
    expect(parsed.isBundleRequest).toBe(true);
    expect(parsed.room).toBe('living');
    expect(parsed.budgetAmount).toBe(20000);
    expect(parsed.budgetCurrencyCode).toBe('SAR');
  });

  it('extracts Arabic room bundle intent and normalizes Arabic digits', () => {
    const parsed = parseShopperQuery('جهز لي غرفة نوم بميزانية ٢٥٠٠٠ ريال', 'SAR');
    expect(parsed.isBundleRequest).toBe(true);
    expect(parsed.room).toBe('bedroom');
    expect(parsed.budgetAmount).toBe(25000);
    expect(parsed.budgetCurrencyCode).toBe('SAR');
  });
});

describe('POST /api/assistant/chat', () => {
  it('rejects invalid or empty messages with 400', async () => {
    const empty = await request(app).post('/api/assistant/chat').send({ messages: [] });
    expect(empty.status).toBe(400);

    const blank = await request(app)
      .post('/api/assistant/chat')
      .send({ messages: [{ role: 'user', content: '   ' }] });
    expect(blank.status).toBe(400);

    const lastAssistant = await request(app)
      .post('/api/assistant/chat')
      .send({
        messages: [
          { role: 'user', content: 'Hi' },
          { role: 'assistant', content: 'Hello!' },
        ],
      });
    expect(lastAssistant.status).toBe(400);
  });

  it('returns real active products under USD budget for English queries', async () => {
    const res = await request(app)
      .post('/api/assistant/chat')
      .send({
        messages: [{ role: 'user', content: 'Show me walnut tables under $1500' }],
        locale: 'en',
        currency: 'USD',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const { reply, products } = res.body.data;
    expect(typeof reply).toBe('string');
    expect(reply.length).toBeGreaterThan(10);
    expect(products.length).toBeGreaterThan(0);
    expect(products.every((p) => p.category?.slug === 'tables')).toBe(true);
    expect(products.every((p) => p.effectivePrice <= 1500)).toBe(true);
  });

  it('returns Arabic copy and sofa picks for Arabic queries', async () => {
    const res = await request(app)
      .post('/api/assistant/chat')
      .set('Accept-Language', 'ar')
      .send({
        messages: [{ role: 'user', content: 'أريد كنبة مريحة للصالون' }],
        locale: 'ar',
        currency: 'USD',
      });

    expect(res.status).toBe(200);
    const { reply, products } = res.body.data;
    expect(/[\u0600-\u06FF]/.test(reply)).toBe(true);
    expect(products.length).toBeGreaterThan(0);
    expect(products.every((p) => p.category?.slug === 'sofas-couches')).toBe(true);
    expect(products[0].nameAr).toBeTruthy();
  });

  it('converts SAR budgets cleanly when filtering products', async () => {
    const res = await request(app)
      .post('/api/assistant/chat')
      .set('X-Currency', 'SAR')
      .send({
        messages: [{ role: 'user', content: 'sofas under 7500 SAR' }],
        locale: 'en',
        currency: 'SAR',
      });

    expect(res.status).toBe(200);
    const { products } = res.body.data;
    expect(products.length).toBeGreaterThan(0);
    expect(products.every((p) => p.category?.slug === 'sofas-couches')).toBe(true);
    expect(products.every((p) => p.effectivePrice <= 2000.01)).toBe(true);
  });

  it('builds a coordinated living room bundle within SAR budget', async () => {
    const res = await request(app)
      .post('/api/assistant/chat')
      .set('X-Currency', 'SAR')
      .send({
        messages: [{ role: 'user', content: 'Furnish my living room under 20000 SAR' }],
        locale: 'en',
        currency: 'SAR',
      });

    expect(res.status).toBe(200);
    const { bundle } = res.body.data;
    expect(bundle).toBeTruthy();
    expect(bundle.room).toBe('living');
    expect(bundle.items.length).toBeGreaterThanOrEqual(2);
    const slugs = new Set(bundle.items.map((i) => i.category?.slug));
    expect(slugs.size).toBe(bundle.items.length);
    expect(bundle.totalUsd).toBeLessThanOrEqual(20000 / 3.75 + 0.01);
  });

  it('builds a bedroom bundle in Arabic', async () => {
    const res = await request(app)
      .post('/api/assistant/chat')
      .set('Accept-Language', 'ar')
      .set('X-Currency', 'SAR')
      .send({
        messages: [{ role: 'user', content: 'جهز لي غرفة نوم بميزانية 25000 ريال' }],
        locale: 'ar',
        currency: 'SAR',
      });

    expect(res.status).toBe(200);
    const { reply, bundle } = res.body.data;
    expect(/[\u0600-\u06FF]/.test(reply)).toBe(true);
    expect(bundle).toBeTruthy();
    expect(bundle.room).toBe('bedroom');
    expect(bundle.items.length).toBeGreaterThanOrEqual(2);
  });
});
