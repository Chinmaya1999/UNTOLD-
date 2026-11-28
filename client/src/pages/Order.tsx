import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Empty, Meta, Notice, Wordmark } from '../components/ui.tsx';
import { api } from '../lib/api.ts';
import { money } from '../lib/format.ts';
import { read, write } from '../lib/storage.ts';
import { useStore } from '../lib/store.tsx';
import type { OrderView } from './Account.tsx';

const COPY: Record<string, [string, string]> = {
  pending_payment: ['Awaiting payment', 'We have not received payment confirmation yet. This page updates on its own.'],
  paid: ['Order confirmed', 'Your payment has been verified. Thank you.'],
  processing: ['Being prepared', 'Your order is being prepared.'], shipped: ['On its way', 'Your order has shipped.'], delivered: ['Delivered', 'Your order has been delivered.'],
  cancelled: ['Order cancelled', 'This order was cancelled.'], return_requested: ['Return requested', 'We have your return request.'], returned: ['Returned', 'Your return has been received.'],
  refunded: ['Refunded', 'A refund has been issued.'], needs_review: ['Under review', 'We received a payment that needs checking. Our team will be in touch.'],
};

export default function Order() {
  const { number } = useParams();
  const [params] = useSearchParams();
  const { clearCart } = useStore();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const token = params.get('token') ?? '';
  const path = `/orders/${number}`;

  useEffect(() => { api<OrderView>(`${path}?token=${encodeURIComponent(token)}`).then((o) => { setOrder(o); setError(''); }).catch((e: Error) => setError(e.message)); }, [path, token, tick]);
  // Poll while payment is outstanding, backing off and giving up after a few minutes.
  useEffect(() => {
    if (order?.status !== 'pending_payment' || tick > 40) return;
    const t = setTimeout(() => setTick((n) => n + 1), tick < 10 ? 2500 : 8000);
    return () => clearTimeout(t);
  }, [order, tick]);
  useEffect(() => {
    if (order?.paymentStatus === 'paid' && read('untold.pendingOrder', '') === order.number) { clearCart(); write('untold.pendingOrder', ''); }
  }, [order, clearCart]);

  if (error && !order) return <Empty title="Order unavailable"><p className="opacity-70">{error}</p><Link to="/" className="btn">Home</Link></Empty>;
  if (!order) return <div className="grid min-h-svh place-items-center" role="status"><Wordmark className="w-40 animate-pulse" /></div>;
  const [title, text] = COPY[order.status] ?? [order.status, ''];
  const cancelled = params.has('cancelled') && order.status === 'pending_payment';
  return (
    <div className="shell mx-auto max-w-3xl pb-24 pt-40">
      <Meta title={`Order ${order.number}`} />
      <p className="wide opacity-60">Order {order.number}</p>
      <h1 className="display mt-3 text-6xl sm:text-8xl" role="status">{cancelled ? 'Payment not completed' : title}</h1>
      <p className="mt-4 opacity-75">{cancelled ? 'You left the payment page. You have not been charged. Cancel this order to release the items, then check out again.' : text}</p>
      {order.status === 'pending_payment' && <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={() => setTick((n) => n + 1)}>Check again</button>
        <button type="button" className="btn" onClick={async () => { try { await api(`${path}/cancel`, 'POST', { token }); setTick((n) => n + 1); } catch (e) { setError((e as Error).message); } }}>Cancel order</button></div>}
      {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
      {order.tracking?.number && <p className="mt-6">Tracking: {order.tracking.carrier} {order.tracking.url ? <a className="link" href={order.tracking.url} target="_blank" rel="noreferrer">{order.tracking.number}</a> : order.tracking.number}</p>}
      <ul className="mt-10 divide-y divide-current/20 border-y border-current/20">{order.lines.map((l) => <li key={l.sku} className="flex justify-between gap-4 py-4 text-sm"><span>{l.name}<span className="block opacity-60">{l.colourName} · {l.size} · × {l.qty}</span></span><span>{money(l.lineTotal, order.currency)}</span></li>)}</ul>
      <dl className="mt-4 grid grid-cols-[1fr_auto] gap-2 text-sm">
        <dt>Subtotal</dt><dd>{money(order.subtotal!, order.currency)}</dd>
        {order.discount ? <><dt>Discount</dt><dd>−{money(order.discount, order.currency)}</dd></> : null}
        <dt>Delivery</dt><dd>{money(order.shipping!, order.currency)}</dd>
        <dt>{order.pricesIncludeTax ? 'Includes ' : ''}{order.taxLabel}</dt><dd>{money(order.tax!, order.currency)}</dd>
        <dt className="text-lg font-semibold">Total</dt><dd className="text-lg font-semibold">{money(order.total, order.currency)}</dd>
      </dl>
      <p className="mt-8 text-xs opacity-60">Bookmark this page to check your order later.</p>
    </div>
  );
}
