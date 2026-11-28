import { Router } from 'express';
import multer from 'multer';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { requirePermission } from '../auth.ts';
import { Collection, Coupon, Media, Order, Product, Subscriber, User } from '../models.ts';
import { collectionBody, contentBodies, couponBody, productBody, settingsBody } from '../schemas.ts';
import { getContent, getSettings, saveDoc } from '../services/content.ts';
import { cancelUnpaid, HttpError, releaseStock } from '../services/orders.ts';
import type { PaymentGateway } from '../services/payments.ts';
import { storeUpload } from '../services/storage.ts';
import { ROLES, type OrderStatus } from '../../../shared/types.ts';

const REVENUE = ['paid', 'processing', 'shipped', 'delivered', 'return_requested', 'returned'];
/** Manual status changes. Payment states are only ever set by the payment provider. */
export const TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending_payment: ['cancelled'], paid: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['delivered'],
  delivered: ['return_requested'], return_requested: ['returned', 'delivered'], needs_review: ['processing', 'cancelled'],
};
const found = <T,>(v: T): NonNullable<T> => { if (!v) throw new HttpError(404, 'Not found.'); return v!; };

export function adminRouter(gateway: PaymentGateway | null) {
  const r = Router();

  r.get('/dashboard', requirePermission('dashboard'), async (_req, res) => {
    const settings = await getSettings();
    const match = { status: { $in: REVENUE }, currency: settings.currency };
    const since = new Date(Date.now() - 30 * 864e5);
    const [totals, daily, best, collections, customers, orderCount, subscribers, products] = await Promise.all([
      Order.aggregate([{ $match: match }, { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
      Order.aggregate([{ $match: { ...match, paidAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Order.aggregate([{ $match: match }, { $unwind: '$lines' }, { $group: { _id: '$lines.slug', name: { $first: '$lines.name' }, units: { $sum: '$lines.qty' }, sales: { $sum: '$lines.lineTotal' } } }, { $sort: { units: -1 } }, { $limit: 8 }]),
      // A product in two collections counts towards both, so these do not sum to total revenue.
      Order.aggregate([{ $match: match }, { $unwind: '$lines' }, { $unwind: '$lines.collections' }, { $group: { _id: '$lines.collections', units: { $sum: '$lines.qty' }, sales: { $sum: '$lines.lineTotal' } } }, { $sort: { sales: -1 } }]),
      User.countDocuments({ role: 'customer' }), Order.countDocuments(), Subscriber.countDocuments(),
      Product.find().select('slug name price variants sizes status').lean(),
    ]);
    const revenue = totals[0]?.revenue ?? 0, paidOrders = totals[0]?.orders ?? 0;
    res.json({
      currency: settings.currency, revenue, paidOrders, orderCount, aov: paidOrders ? Math.round(revenue / paidOrders) : 0, customers, subscribers, daily, best, collections,
      lowStock: products.flatMap((p) => p.variants.filter((v) => v.stock! <= settings.lowStockThreshold).map((v) => ({ slug: p.slug, name: p.name, sku: v.sku, colour: v.colour, size: v.size, stock: v.stock }))).slice(0, 100),
      setup: {
        products: products.length, unpriced: products.filter((p) => p.price === null).length, withoutStock: products.filter((p) => !p.variants.length).length,
        tax: settings.taxRate !== null, shipping: settings.shippingMethods.length > 0, policies: Boolean(settings.shippingPolicy && settings.returnPolicy), payments: Boolean(gateway),
      },
    });
  });

  for (const [path, Model, schema, perm, sort] of [
    ['products', Product, productBody, 'products', { sort: 1 }],
    ['collections', Collection, collectionBody, 'collections', { number: 1 }],
    ['coupons', Coupon, couponBody, 'coupons', { createdAt: -1 }],
  ] as const) {
    const M = Model as unknown as typeof Product;
    const g = Router();
    g.use(requirePermission(perm));
    g.get('/', async (_req, res) => { res.json(await M.find().sort(sort).lean()); });
    g.post('/', async (req, res) => { res.status(201).json(await M.create(schema.parse(req.body) as never)); });
    g.put('/:id', async (req, res) => {
      if (!isValidObjectId(req.params.id)) throw new HttpError(404, 'Not found.');
      const body = schema.parse(req.body);
      // Optimistic lock: a sale that changed stock since this form was loaded must not be overwritten.
      const stamp = z.string().datetime().parse(req.body.updatedAt);
      const doc = await M.findOneAndUpdate({ _id: req.params.id, updatedAt: new Date(stamp) }, body as never, { returnDocument: 'after', runValidators: true });
      if (!doc) {
        found(await M.exists({ _id: req.params.id }));
        throw new HttpError(409, 'This record changed since you opened it. Reload and apply your edit again.');
      }
      res.json(doc);
    });
    g.delete('/:id', async (req, res) => {
      if (!isValidObjectId(req.params.id)) throw new HttpError(404, 'Not found.');
      found(await M.findByIdAndDelete(req.params.id)); res.json({ ok: true });
    });
    r.use(`/${path}`, g);
  }

  r.get('/orders', requirePermission('orders'), async (req, res) => {
    const status = z.string().max(30).optional().parse(req.query.status);
    res.json(await Order.find(status ? { status } : {}).sort({ createdAt: -1 }).limit(500).select('-accessToken').lean());
  });
  r.patch('/orders/:number', requirePermission('orders'), async (req, res) => {
    const body = z.object({
      status: z.string().max(30).optional(), note: z.string().max(1000).optional(), restock: z.boolean().optional(),
      tracking: z.object({ carrier: z.string().max(80), number: z.string().max(120), url: z.string().max(500).regex(/^($|https:\/\/)/) }).optional(),
    }).parse(req.body);
    const o = found(await Order.findOne({ number: req.params.number }));
    const by = req.user!.email;
    if (body.tracking) await Order.updateOne({ _id: o._id }, { tracking: body.tracking });
    if (body.status && body.status !== o.status) {
      if (!TRANSITIONS[o.status as OrderStatus]?.includes(body.status as OrderStatus)) throw new HttpError(409, `An order cannot move from ${o.status} to ${body.status}.`);
      if (o.status === 'pending_payment') {
        if (o.paymentSessionId) {
          if (!gateway) throw new HttpError(503, 'Payments are not configured.');
          await gateway.expireSession(o.paymentSessionId).catch(() => { throw new HttpError(409, 'The payment page could not be closed. Payment may be in progress.'); });
        }
        await cancelUnpaid(o._id, body.note ?? 'Cancelled by staff', by);
      } else {
        const changed = await Order.findOneAndUpdate({ _id: o._id, status: o.status }, { status: body.status, $push: { history: { status: body.status, note: body.note ?? '', by } } });
        if (!changed) throw new HttpError(409, 'The order changed. Reload and try again.');
        if (body.restock && ['cancelled', 'returned'].includes(body.status)) await releaseStock(o._id);
      }
    } else if (body.note) await Order.updateOne({ _id: o._id }, { $push: { history: { status: o.status, note: body.note, by } } });
    res.json(await Order.findById(o._id).select('-accessToken').lean());
  });
  r.post('/orders/:number/refund', requirePermission('orders'), async (req, res) => {
    const o = found(await Order.findOne({ number: req.params.number }));
    if (o.paymentStatus !== 'paid' || !o.paymentIntentId) throw new HttpError(409, 'There is no captured payment to refund.');
    if (!gateway) throw new HttpError(503, 'Payments are not configured.');
    await gateway.refund(o.paymentIntentId, o.number).catch((e) => { console.error('refund failed', e); throw new HttpError(502, 'The payment provider rejected the refund.'); });
    await Order.updateOne({ _id: o._id }, { status: 'refunded', paymentStatus: 'refunded', $push: { history: { status: 'refunded', note: 'Full refund issued', by: req.user!.email } } });
    res.json(await Order.findById(o._id).select('-accessToken').lean());
  });

  r.get('/customers', requirePermission('customers'), async (_req, res) => {
    const [users, stats] = await Promise.all([
      User.find({ role: 'customer' }).sort({ createdAt: -1 }).limit(1000).select('email name member wishlist createdAt').lean(),
      Order.aggregate([{ $match: { status: { $in: REVENUE } } }, { $group: { _id: '$email', orders: { $sum: 1 }, spent: { $sum: '$total' } } }]),
    ]);
    const by = new Map(stats.map((s) => [s._id, s]));
    res.json(users.map((u) => ({ ...u, orders: by.get(u.email)?.orders ?? 0, spent: by.get(u.email)?.spent ?? 0 })));
  });
  r.get('/customers/:id/orders', requirePermission('customers'), async (req, res) => {
    if (!isValidObjectId(req.params.id)) throw new HttpError(404, 'Not found.');
    res.json(await Order.find({ user: req.params.id }).sort({ createdAt: -1 }).select('-accessToken').lean());
  });
  r.get('/subscribers', requirePermission('content'), async (_req, res) => { res.json(await Subscriber.find().sort({ createdAt: -1 }).lean()); });

  r.get('/staff', requirePermission('roles'), async (_req, res) => { res.json(await User.find({ role: { $ne: 'customer' } }).select('email name role').lean()); });
  r.put('/staff', requirePermission('roles'), async (req, res) => {
    const body = z.object({ email: z.string().toLowerCase(), role: z.enum(ROLES) }).parse(req.body);
    if (body.email === req.user!.email) throw new HttpError(409, 'You cannot change your own role.');
    // Bumping tokenVersion signs the person out, so the new role starts with a fresh session.
    found(await User.findOneAndUpdate({ email: body.email }, { role: body.role, $inc: { tokenVersion: 1 } }));
    res.json({ ok: true });
  });

  r.get('/settings', requirePermission('settings'), async (_req, res) => { res.json(await getSettings()); });
  r.put('/settings', requirePermission('settings'), async (req, res) => {
    const body = settingsBody.parse(req.body); await saveDoc('settings', body); res.json(body);
  });
  r.get('/content', requirePermission('content'), async (_req, res) => { res.json(await getContent()); });
  r.put('/content/:key', requirePermission('content'), async (req, res) => {
    const key = req.params.key as keyof typeof contentBodies;
    if (!Object.hasOwn(contentBodies, key)) throw new HttpError(404, 'Unknown section.');
    const body = contentBodies[key].parse(req.body); await saveDoc(`content:${key}`, body); res.json(body);
  });

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 80 * 1024 * 1024, files: 1 } });
  r.get('/media', requirePermission('media'), async (_req, res) => { res.json(await Media.find().sort({ createdAt: -1 }).limit(500).lean()); });
  r.post('/media', requirePermission('media'), upload.single('file'), async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Choose a file.');
    const meta = z.object({ kind: z.enum(['mockup', 'photo', 'campaign']), alt: z.string().max(200).default('') }).parse(req.body);
    res.status(201).json(await Media.create({ ...(await storeUpload(req.file.buffer, req.file.mimetype)), ...meta }));
  });
  return r;
}
