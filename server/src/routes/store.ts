import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { endSession, hashPassword, publicUser, requireUser, startSession, verifyPassword } from '../auth.ts';
import { config } from '../config.ts';
import { Collection, Coupon, Order, Product, Subscriber, User } from '../models.ts';
import { checkoutBody, email, password, quoteBody } from '../schemas.ts';
import { getContent, getSettings } from '../services/content.ts';
import { cancelUnpaid, createPendingOrder, HttpError } from '../services/orders.ts';
import type { PaymentGateway } from '../services/payments.ts';
import { buildQuote, type CouponRule } from '../services/pricing.ts';
import type { Product as ProductType } from '../../../shared/types.ts';

const visible = (member: boolean): Record<string, unknown> => ({ status: 'published', ...(member ? {} : { memberOnly: false }) });
const HIDDEN = '-_id -__v -internalNotes -createdAt';

export function storeRouter(gateway: PaymentGateway | null, limits = true) {
  const r = Router();
  const limit = (max: number) => rateLimit({ windowMs: 15 * 60_000, limit: max, standardHeaders: true, legacyHeaders: false, skip: () => !limits, message: { error: 'Too many attempts. Please wait a few minutes.' } });

  r.get('/catalogue', async (req, res) => {
    const [products, collections, settings, content] = await Promise.all([
      Product.find(visible(Boolean(req.user?.member))).sort({ sort: 1 }).select(HIDDEN).lean(),
      Collection.find({ status: 'published' }).sort({ number: 1 }).select('-_id -__v').lean(),
      getSettings(), getContent(),
    ]);
    res.json({ products, collections, settings, content, paymentsEnabled: Boolean(gateway) });
  });

  async function quoteFor(body: z.infer<typeof quoteBody>, member: boolean) {
    const code = body.couponCode?.toUpperCase() || null;
    const [products, settings, coupon] = await Promise.all([
      Product.find({ slug: { $in: body.lines.map((l) => l.slug) } }).lean(), getSettings(),
      code ? Coupon.findOne({ code }).lean() : null,
    ]);
    const list = products as unknown as ProductType[];
    return { products: list, quote: buildQuote({ lines: body.lines, products: list, settings, coupon: coupon as CouponRule | null, couponCode: code, shippingId: body.shippingId, member }), settings };
  }

  r.post('/cart/quote', limit(600), async (req, res) => {
    res.json((await quoteFor(quoteBody.parse(req.body), Boolean(req.user?.member))).quote);
  });

  r.post('/checkout', limit(20), async (req, res) => {
    if (!gateway) throw new HttpError(503, 'Online payment is not yet available. No order has been placed.');
    const body = checkoutBody.parse(req.body);
    const { products, quote, settings } = await quoteFor(body, Boolean(req.user?.member));
    const countries = settings.shippingCountries;
    if (countries.length && !countries.includes(body.shippingAddress.country)) throw new HttpError(400, 'We do not currently deliver to that country.');
    const order = await createPendingOrder(quote, {
      email: body.email, userId: req.user?.id ?? null, shippingAddress: body.shippingAddress,
      billingAddress: body.billingAddress ?? body.shippingAddress, collections: new Map(products.map((p) => [p.slug, p.collections])),
    });
    const link = `${config.publicUrl}/order/${order.number}?token=${order.accessToken}`;
    try {
      const s = await gateway.createSession({ orderNumber: order.number, email: body.email, currency: order.currency!, total: order.total!, successUrl: link, cancelUrl: `${link}&cancelled=1` });
      await Order.updateOne({ _id: order._id }, { paymentSessionId: s.id });
      res.status(201).json({ url: s.url, number: order.number });
    } catch (e) {
      await cancelUnpaid(order._id, 'Payment session could not be created');
      console.error('payment session failed', e);
      throw new HttpError(502, 'We could not reach the payment provider. You have not been charged.');
    }
  });

  async function findOrder(number: string, token: unknown, userId?: string) {
    const o = await Order.findOne({ number });
    if (!o || !(token === o.accessToken || (userId && String(o.user) === userId))) throw new HttpError(404, 'Order not found.');
    return o;
  }
  r.get('/orders/:number', limit(300), async (req, res) => {
    const o = (await findOrder(String(req.params.number), req.query.token, req.user?.id)).toObject() as unknown as Record<string, unknown>;
    for (const k of ['_id', '__v', 'accessToken', 'paymentSessionId', 'paymentIntentId', 'user', 'history', 'stockReserved']) delete o[k];
    res.json(o);
  });
  r.post('/orders/:number/cancel', limit(30), async (req, res) => {
    const o = await findOrder(String(req.params.number), req.body?.token, req.user?.id);
    if (o.status !== 'pending_payment') throw new HttpError(409, 'This order can no longer be cancelled here.');
    // Close the payment page first so the customer cannot pay for released stock.
    if (o.paymentSessionId && gateway) await gateway.expireSession(o.paymentSessionId).catch(() => { throw new HttpError(409, 'Payment is already in progress. Please check again shortly.'); });
    await cancelUnpaid(o._id, 'Cancelled by customer', 'customer');
    res.json({ ok: true });
  });
  r.post('/orders/:number/return', requireUser, async (req, res) => {
    const { reason } = z.object({ reason: z.string().trim().min(5).max(1000) }).parse(req.body);
    const o = await Order.findOneAndUpdate({ number: req.params.number, user: req.user!.id, status: 'delivered' },
      { status: 'return_requested', $push: { history: { status: 'return_requested', note: reason, by: 'customer' } } });
    if (!o) throw new HttpError(409, 'A return cannot be requested for this order.');
    res.json({ ok: true });
  });

  r.post('/newsletter', limit(10), async (req, res) => {
    const body = z.object({ email }).parse(req.body);
    await Subscriber.updateOne(body, body, { upsert: true });
    res.json({ ok: true });
  });

  const credentials = z.object({ email, password: z.string().min(1).max(72) });
  r.post('/auth/register', limit(10), async (req, res) => {
    const body = z.object({ email, password, name: z.string().trim().min(2).max(100) }).parse(req.body);
    if (await User.exists({ email: body.email })) throw new HttpError(409, 'An account with this email already exists.');
    const u = await User.create({ email: body.email, name: body.name, passwordHash: await hashPassword(body.password) });
    startSession(res, u);
    res.status(201).json(publicUser(u));
  });
  // Compared against when the email is unknown, so timing does not reveal which accounts exist.
  const dummy = hashPassword('timing-equaliser');
  r.post('/auth/login', limit(15), async (req, res) => {
    const body = credentials.parse(req.body);
    const u = await User.findOne({ email: body.email });
    const ok = await verifyPassword(body.password, u?.passwordHash ?? await dummy);
    if (!u || !ok) throw new HttpError(401, 'Email or password is incorrect.');
    startSession(res, u);
    res.json(publicUser(u));
  });
  r.post('/auth/logout', (_req, res) => { endSession(res); res.json({ ok: true }); });
  r.get('/auth/me', (req, res) => { res.json(req.user ?? null); });

  const me = Router();
  me.use(requireUser);
  me.get('/', async (req, res) => {
    const [u, orders] = await Promise.all([
      User.findById(req.user!.id).lean(),
      Order.find({ user: req.user!.id }).sort({ createdAt: -1 }).limit(100).select('number status paymentStatus total currency createdAt tracking lines accessToken').lean(),
    ]);
    res.json({ wishlist: u!.wishlist, looks: u!.looks, orders });
  });
  me.put('/wishlist', async (req, res) => {
    const { slugs } = z.object({ slugs: z.array(z.string().max(80)).max(200) }).parse(req.body);
    await User.updateOne({ _id: req.user!.id }, { wishlist: [...new Set(slugs)] });
    res.json({ ok: true });
  });
  me.post('/membership', async (req, res) => {
    const { join } = z.object({ join: z.boolean() }).parse(req.body);
    const u = await User.findByIdAndUpdate(req.user!.id, { member: join }, { returnDocument: 'after' });
    res.json(publicUser(u!));
  });
  me.post('/looks', async (req, res) => {
    const look = z.object({ name: z.string().trim().min(1).max(60), items: z.array(z.object({ slug: z.string().max(80), colour: z.string().max(60) })).min(1).max(6) }).parse(req.body);
    const u = await User.findById(req.user!.id);
    if (u!.looks.length >= 30) throw new HttpError(409, 'You can save up to 30 looks.');
    u!.looks.push(look); await u!.save();
    res.status(201).json(u!.looks);
  });
  me.delete('/looks/:id', async (req, res) => {
    await User.updateOne({ _id: req.user!.id }, { $pull: { looks: { _id: req.params.id } } });
    res.json({ ok: true });
  });
  r.use('/me', me);
  return r;
}
