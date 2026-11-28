import { existsSync } from 'node:fs';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import Stripe from 'stripe';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { hashPassword } from '../src/auth.ts';
import { Coupon, Order, Product, User } from '../src/models.ts';
import { saveDoc } from '../src/services/content.ts';
import { stripeGateway, type PaymentGateway } from '../src/services/payments.ts';
import { buildQuote } from '../src/services/pricing.ts';
import { collections, products as catalogue } from '../src/seed/catalogue.ts';
import { defaultContent, defaultSettings } from '../src/seed/defaults.ts';
import { collectionBody, contentBodies, productBody, settingsBody } from '../src/schemas.ts';
import type { Product as ProductType, Role, Settings } from '../../shared/types.ts';

// All prices, sizes and stock below are test fixtures, not catalogue data.
const WEBHOOK = 'whsec_test_secret';
const settings: Settings = { ...defaultSettings, taxRate: 5, shippingMethods: [{ id: 'standard', name: 'Standard', price: 2500, freeOver: 50000, eta: '' }] };
const fixture = (over: Partial<ProductType> = {}): ProductType => ({
  ...structuredClone(catalogue.find((p) => p.slug === 'resonance-tee')!), price: 10000, sizes: ['M', 'L'],
  variants: [{ sku: 'RES-M', colour: 'white', size: 'M', stock: 3 }, { sku: 'RES-L', colour: 'white', size: 'L', stock: 0 }], ...over,
});
const line = { slug: 'resonance-tee', colour: 'white', size: 'M', qty: 2 };
const address = { name: 'Test Buyer', line1: '1 Test Street', city: 'Dubai', country: 'AE', phone: '+971500000000' };
const checkout = { lines: [line], email: 'buyer@example.com', shippingAddress: address, shippingId: 'standard' };

describe('pricing', () => {
  const base = { products: [fixture()], settings, lines: [line] };
  it('adds shipping and extracts inclusive tax', () => {
    const q = buildQuote(base);
    expect(q).toMatchObject({ subtotal: 20000, shipping: 2500, total: 22500, tax: 1071, purchasable: true });
  });
  it('adds exclusive tax on top', () => {
    expect(buildQuote({ ...base, settings: { ...settings, pricesIncludeTax: false } })).toMatchObject({ tax: 1125, total: 23625 });
  });
  it('applies discounts before free-shipping thresholds', () => {
    const coupon = { code: 'TEN', type: 'percent' as const, value: 10, minSubtotal: 0, maxUses: null, used: 0, expiresAt: null, active: true, membersOnly: false };
    expect(buildQuote({ ...base, coupon, couponCode: 'TEN' })).toMatchObject({ discount: 2000, total: 20500 });
    expect(buildQuote({ ...base, coupon: { ...coupon, membersOnly: true }, couponCode: 'TEN' }).purchasable).toBe(false);
  });
  it('refuses unpriced pieces, unconfigured tax and over-stock quantities', () => {
    expect(buildQuote({ ...base, products: [fixture({ price: null })] }).purchasable).toBe(false);
    expect(buildQuote({ ...base, settings: defaultSettings })).toMatchObject({ total: null, purchasable: false });
    expect(buildQuote({ ...base, lines: [line, line] }).lines[0].issue).toBe('Only 3 left.');
  });
});

describe('catalogue data', () => {
  it('passes the same validation the admin uses', () => {
    for (const p of catalogue) expect(() => productBody.parse(p), p.slug).not.toThrow();
    for (const c of collections) expect(() => collectionBody.parse(c), c.slug).not.toThrow();
    for (const [k, schema] of Object.entries(contentBodies)) expect(() => schema.parse(defaultContent[k as keyof typeof defaultContent]), k).not.toThrow();
    expect(() => settingsBody.parse(defaultSettings)).not.toThrow();
  });
  it('invents no commercial data', () => {
    for (const p of catalogue) expect([p.price, p.sizes.length, p.variants.length]).toEqual([null, 0, 0]);
  });
  it('has unique slugs, known collections and story links', () => {
    const slugs = catalogue.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const p of catalogue) for (const c of p.collections) expect(collections.map((x) => x.slug)).toContain(c);
    for (const s of defaultContent.stories.items) for (const p of s.products) expect(slugs).toContain(p);
  });
  const media = path.resolve(import.meta.dirname, '../../client/public');
  it.skipIf(!existsSync(path.join(media, 'media/catalogue')))('references only media that was extracted', () => {
    const urls = [...catalogue.flatMap((p) => p.colours.flatMap((c) => c.images.map((i) => i.url))), ...collections.map((c) => c.hero), ...defaultContent.stories.items.flatMap((s) => s.images), ...defaultContent.home.heroImages];
    for (const u of urls) expect(existsSync(path.join(media, u)), u).toBe(true);
  });
});

describe('API', () => {
  let db: MongoMemoryServer;
  const real = stripeGateway('sk_test_dummy', WEBHOOK);
  const calls = { refunds: 0, expired: 0, fail: false, n: 0 };
  // Network calls are stubbed; signature verification is Stripe's real implementation.
  const gateway: PaymentGateway = {
    async createSession() { if (calls.fail) throw new Error('down'); const id = `cs_test_${++calls.n}`; return { id, url: `https://pay.example/${id}` }; },
    async expireSession() { calls.expired++; }, async refund() { calls.refunds++; }, parseWebhook: real.parseWebhook,
  };
  const app = createApp({ gateway, rateLimits: false });

  const stock = async () => (await Product.findOne({ slug: line.slug }).lean())!.variants[0].stock;
  const webhook = (type: string, object: object, secret = WEBHOOK) => {
    const payload = JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object } });
    return request(app).post('/api/webhooks/stripe').set('content-type', 'application/json')
      .set('stripe-signature', Stripe.webhooks.generateTestHeaderString({ payload, secret })).send(payload);
  };
  const paidEvent = (o: { paymentSessionId?: string | null; total?: number | null }, over = {}) =>
    ({ id: o.paymentSessionId, payment_status: 'paid', amount_total: o.total, currency: 'aed', payment_intent: 'pi_1', ...over });
  const place = async () => { await request(app).post('/api/checkout').send(checkout).expect(201); return (await Order.findOne().sort({ createdAt: -1 }))!; };
  const signIn = async (role: Role) => {
    await User.create({ email: `${role}@example.com`, name: role, role, passwordHash: await hashPassword('correct-horse-battery') });
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: `${role}@example.com`, password: 'correct-horse-battery' }).expect(200);
    return agent;
  };

  beforeAll(async () => {
    db = await MongoMemoryServer.create();
    await mongoose.connect(db.getUri());
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  });
  afterAll(async () => { await mongoose.disconnect(); await db?.stop(); });
  beforeEach(async () => {
    calls.fail = false;
    await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));
    await saveDoc('settings', settings); await Product.create(fixture());
  });

  it('closes checkout when payments are not configured', async () => {
    await request(createApp({ gateway: null, rateLimits: false })).post('/api/checkout').send(checkout).expect(503);
    expect(await Order.countDocuments()).toBe(0);
  });
  it('ignores client prices and reserves stock for a pending order', async () => {
    await request(app).post('/api/checkout').send({ ...checkout, total: 1, lines: [{ ...line, unitPrice: 1 }] }).expect(201);
    expect((await Order.findOne())!).toMatchObject({ total: 22500, status: 'pending_payment', paymentStatus: 'unpaid' });
    expect(await stock()).toBe(1);
    await request(app).post('/api/checkout').send(checkout).expect(409);
  });
  it('never oversells under concurrent checkouts', async () => {
    const results = await Promise.all(Array.from({ length: 6 }, () => request(app).post('/api/checkout').send({ ...checkout, lines: [{ ...line, qty: 1 }] })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(await stock()).toBe(0);
  });
  it('releases stock when the payment provider is unreachable', async () => {
    calls.fail = true;
    await request(app).post('/api/checkout').send(checkout).expect(502);
    expect(await stock()).toBe(3);
    expect((await Order.findOne())!.status).toBe('cancelled');
  });
  it('marks paid only on a correctly signed webhook, once', async () => {
    await Coupon.create({ code: 'FIVE', type: 'fixed', value: 500 });
    await request(app).post('/api/checkout').send({ ...checkout, couponCode: 'five' }).expect(201);
    const o = (await Order.findOne())!;
    await webhook('checkout.session.completed', paidEvent(o), 'whsec_wrong').expect(400);
    const view = await request(app).get(`/api/orders/${o.number}?token=${o.accessToken}`).expect(200);
    expect(view.body.paymentStatus).toBe('unpaid');
    await webhook('checkout.session.completed', paidEvent(o)).expect(200);
    await webhook('checkout.session.completed', paidEvent(o)).expect(200);
    expect((await Order.findById(o._id))!).toMatchObject({ status: 'paid', paymentStatus: 'paid' });
    expect((await Coupon.findOne())!.used).toBe(1);
    expect(await stock()).toBe(1);
  });
  it('holds mismatched amounts for review', async () => {
    const o = await place();
    await webhook('checkout.session.completed', paidEvent(o, { amount_total: 100 })).expect(200);
    expect((await Order.findById(o._id))!.status).toBe('needs_review');
  });
  it('returns stock once when a session expires', async () => {
    const o = await place();
    await webhook('checkout.session.expired', { id: o.paymentSessionId }).expect(200);
    await webhook('checkout.session.expired', { id: o.paymentSessionId }).expect(200);
    expect(await stock()).toBe(3);
  });
  it('hides orders without the access token', async () => {
    const o = await place();
    await request(app).get(`/api/orders/${o.number}`).expect(404);
    await request(app).get(`/api/orders/${o.number}?token=nope`).expect(404);
  });
  it('enforces role permissions', async () => {
    await request(app).get('/api/admin/orders').expect(401);
    const customer = await signIn('customer'), content = await signIn('content_manager'), manager = await signIn('order_manager'), store = await signIn('store_manager');
    await customer.get('/api/admin/products').expect(403);
    await content.get('/api/admin/orders').expect(403);
    await content.get('/api/admin/content').expect(200);
    await manager.get('/api/admin/orders').expect(200);
    await manager.get('/api/admin/settings').expect(403);
    await store.put('/api/admin/staff').send({ email: 'customer@example.com', role: 'super_admin' }).expect(403);
  });
  it('ignores a role supplied at registration', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'x@example.com', name: 'Xi', password: 'long-enough-pass', role: 'super_admin' }).expect(201);
    expect(r.body.role).toBe('customer');
  });
  it('lets staff fulfil and refund, but not mark orders paid', async () => {
    const admin = await signIn('super_admin');
    const o = await place();
    await admin.patch(`/api/admin/orders/${o.number}`).send({ status: 'paid' }).expect(409);
    await admin.post(`/api/admin/orders/${o.number}/refund`).expect(409);
    await webhook('checkout.session.completed', paidEvent(o)).expect(200);
    await admin.patch(`/api/admin/orders/${o.number}`).send({ status: 'processing' }).expect(200);
    await admin.post(`/api/admin/orders/${o.number}/refund`).expect(200);
    expect(calls.refunds).toBe(1);
    const dash = await admin.get('/api/admin/dashboard').expect(200);
    expect(dash.body.revenue).toBe(0);
  });
  it('rejects a stale product edit so sold stock is not overwritten', async () => {
    const admin = await signIn('super_admin');
    const before = (await admin.get('/api/admin/products').expect(200)).body[0];
    await place();
    await admin.put(`/api/admin/products/${before._id}`).send(before).expect(409);
    const fresh = (await admin.get('/api/admin/products')).body[0];
    await admin.put(`/api/admin/products/${fresh._id}`).send({ ...fresh, name: 'Renamed' }).expect(200);
    expect(await stock()).toBe(1);
  });
  it('hides drafts, member pieces and internal notes from the public', async () => {
    await Product.create(fixture({ slug: 'draft-one', status: 'draft' }));
    await Product.create(fixture({ slug: 'members-one', memberOnly: true, variants: [] }));
    const r = await request(app).get('/api/catalogue').expect(200);
    expect(r.body.products.map((p: ProductType) => p.slug)).toEqual(['resonance-tee']);
    expect(r.body.products[0]).not.toHaveProperty('internalNotes');
  });
  it('syncs a signed-in wishlist', async () => {
    const c = await signIn('customer');
    await c.put('/api/me/wishlist').send({ slugs: ['resonance-tee', 'resonance-tee'] }).expect(200);
    expect((await c.get('/api/me').expect(200)).body.wishlist).toEqual(['resonance-tee']);
  });
});
