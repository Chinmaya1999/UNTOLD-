import { randomBytes } from 'node:crypto';
import type Stripe from 'stripe';
import type { Address, Quote } from '../../../shared/types.ts';
import { Coupon, Order, Product } from '../models.ts';

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) { super(message); }
}

type Line = { slug: string; colour: string; size: string; qty: number };

async function adjust(line: Line, delta: number) {
  const match: Record<string, unknown> = { colour: line.colour, size: line.size };
  if (delta < 0) match.stock = { $gte: -delta };
  const r = await Product.updateOne({ slug: line.slug, variants: { $elemMatch: match } }, { $inc: { 'variants.$.stock': delta } });
  return r.modifiedCount === 1;
}

/** Atomically takes stock per variant, rolling back everything if any line is short. */
export async function reserveStock(lines: Line[]) {
  const taken: Line[] = [];
  for (const l of lines) {
    if (await adjust(l, -l.qty)) { taken.push(l); continue; }
    for (const t of taken) await adjust(t, t.qty);
    throw new HttpError(409, 'Stock changed while you were checking out. Please review your bag.');
  }
}

/** Returns reserved stock exactly once, however many callers race to do it. */
export async function releaseStock(orderId: unknown) {
  const order = await Order.findOneAndUpdate({ _id: orderId, stockReserved: true }, { stockReserved: false });
  if (order) for (const l of order.lines) await adjust(l as unknown as Line, l.qty!);
}

export async function createPendingOrder(quote: Quote, input: { email: string; userId: string | null; shippingAddress: Address; billingAddress: Address; collections: Map<string, string[]> }) {
  if (!quote.purchasable || quote.total === null) throw new HttpError(409, 'This bag cannot be purchased yet.', quote.blockers);
  await reserveStock(quote.lines);
  try {
    return await Order.create({
      number: `UT-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`,
      accessToken: randomBytes(24).toString('hex'), user: input.userId, email: input.email,
      lines: quote.lines.map((l) => ({ ...l, collections: input.collections.get(l.slug) ?? [] })),
      currency: quote.currency, subtotal: quote.subtotal, discount: quote.discount, couponCode: quote.couponCode, shipping: quote.shipping,
      tax: quote.tax, taxLabel: quote.taxLabel, pricesIncludeTax: quote.pricesIncludeTax, total: quote.total, shippingMethod: quote.shippingId,
      shippingAddress: input.shippingAddress, billingAddress: input.billingAddress, stockReserved: true,
      history: [{ status: 'pending_payment', note: 'Order created, awaiting payment', by: 'system' }],
    });
  } catch (e) {
    for (const l of quote.lines) await adjust(l, l.qty);
    throw e;
  }
}

export async function cancelUnpaid(orderId: unknown, note: string, by = 'system') {
  const o = await Order.findOneAndUpdate(
    { _id: orderId, status: 'pending_payment' },
    { status: 'cancelled', $push: { history: { status: 'cancelled', note, by } } },
  );
  if (o) await releaseStock(o._id);
  return Boolean(o);
}

async function markPaid(session: Stripe.Checkout.Session) {
  const order = await Order.findOne({ paymentSessionId: session.id });
  if (!order) return;
  const intent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
  const matches = session.amount_total === order.total && session.currency?.toUpperCase() === order.currency;
  // The status filter makes redelivered events harmless.
  const paid = matches && await Order.findOneAndUpdate(
    { _id: order._id, status: 'pending_payment' },
    { status: 'paid', paymentStatus: 'paid', paymentIntentId: intent, paidAt: new Date(), $push: { history: { status: 'paid', note: 'Payment verified by webhook', by: 'stripe' } } },
  );
  if (paid) {
    if (order.couponCode) await Coupon.updateOne({ code: order.couponCode }, { $inc: { used: 1 } });
    return;
  }
  // Money arrived for a cancelled order, or the amount differs: a person has to look.
  await Order.updateOne(
    { _id: order._id, paymentStatus: 'unpaid' },
    { status: 'needs_review', paymentStatus: 'paid', paymentIntentId: intent, $push: { history: { status: 'needs_review', note: matches ? 'Payment received after the order was closed' : 'Paid amount does not match the order', by: 'stripe' } } },
  );
}

export async function handlePaymentEvent(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      if (event.data.object.payment_status === 'paid') await markPaid(event.data.object);
      break;
    case 'checkout.session.expired':
    case 'checkout.session.async_payment_failed': {
      const o = await Order.findOne({ paymentSessionId: event.data.object.id });
      if (o) await cancelUnpaid(o._id, event.type === 'checkout.session.expired' ? 'Payment window expired' : 'Payment failed');
      break;
    }
    case 'charge.refunded': {
      const c = event.data.object;
      if (c.refunded && typeof c.payment_intent === 'string')
        await Order.updateOne({ paymentIntentId: c.payment_intent, paymentStatus: { $ne: 'refunded' } },
          { status: 'refunded', paymentStatus: 'refunded', $push: { history: { status: 'refunded', note: 'Refund confirmed', by: 'stripe' } } });
      break;
    }
  }
}
