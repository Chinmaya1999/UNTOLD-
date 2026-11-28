import { Link } from 'react-router';
import { BagLines } from '../components/Bag.tsx';
import { Empty, Meta, Notice } from '../components/ui.tsx';
import { money } from '../lib/format.ts';
import { useQuote, useStore } from '../lib/store.tsx';

export default function Cart() {
  const { cart } = useStore();
  const { quote, error } = useQuote();
  if (!cart.length) return <><Meta title="Bag" /><Empty title="Your bag is empty"><Link to="/shop" className="btn">Shop everything</Link></Empty></>;
  return (
    <div className="shell grid gap-10 pb-24 pt-36 lg:grid-cols-[1.6fr_1fr]">
      <Meta title="Bag" />
      <div><h1 className="display mb-6 text-6xl sm:text-8xl">Your bag</h1>{error && <Notice tone="error">{error}</Notice>}{quote ? <BagLines lines={quote.lines} /> : <p className="opacity-60">Loading…</p>}</div>
      {quote && (
        <aside className="h-fit border border-current/20 p-6 lg:sticky lg:top-32">
          <h2 className="wide mb-4">Summary</h2>
          <p className="flex justify-between"><span>Subtotal</span><span>{money(quote.subtotal, quote.currency)}</span></p>
          <p className="mt-2 text-xs opacity-60">Delivery, discounts and tax are calculated at checkout.</p>
          <Link to="/checkout" className="btn btn-solid mt-6 w-full">Checkout</Link>
          <Link to="/shop" className="link mt-4 block text-center text-xs">Continue shopping</Link>
        </aside>
      )}
    </div>
  );
}
