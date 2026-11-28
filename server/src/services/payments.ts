import Stripe from 'stripe';
import { config } from '../config.ts';

export interface SessionRequest {
  orderNumber: string; email: string; currency: string; total: number; successUrl: string; cancelUrl: string;
}
export interface PaymentGateway {
  createSession(r: SessionRequest): Promise<{ id: string; url: string }>;
  expireSession(id: string): Promise<void>;
  refund(paymentIntentId: string, orderNumber: string): Promise<void>;
  parseWebhook(body: Buffer, signature: string): Stripe.Event;
}

export function stripeGateway(secret: string, webhookSecret: string): PaymentGateway {
  const stripe = new Stripe(secret);
  return {
    async createSession(r) {
      // One line for the server-calculated total, so the charge always equals the order record.
      const s = await stripe.checkout.sessions.create({
        mode: 'payment', customer_email: r.email, client_reference_id: r.orderNumber, metadata: { order: r.orderNumber },
        line_items: [{ quantity: 1, price_data: { currency: r.currency.toLowerCase(), unit_amount: r.total, product_data: { name: `UNTOLD order ${r.orderNumber}` } } }],
        success_url: r.successUrl, cancel_url: r.cancelUrl, expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      }, { idempotencyKey: `checkout-${r.orderNumber}` });
      if (!s.url) throw new Error('Payment provider returned no checkout URL');
      return { id: s.id, url: s.url };
    },
    async expireSession(id) { await stripe.checkout.sessions.expire(id); },
    async refund(pi, orderNumber) { await stripe.refunds.create({ payment_intent: pi }, { idempotencyKey: `refund-${orderNumber}` }); },
    parseWebhook(body, signature) { return stripe.webhooks.constructEvent(body, signature, webhookSecret); },
  };
}

/** Without both keys there is no gateway and checkout stays closed. There is no simulated success path. */
export const defaultGateway = (): PaymentGateway | null =>
  config.stripeSecret && config.stripeWebhookSecret ? stripeGateway(config.stripeSecret, config.stripeWebhookSecret) : null;
