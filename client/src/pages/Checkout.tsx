import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { BagLines } from '../components/Bag.tsx';
import { Empty, Field, Meta, Notice } from '../components/ui.tsx';
import { api } from '../lib/api.ts';
import { money } from '../lib/format.ts';
import { write } from '../lib/storage.ts';
import { useCatalogue, useQuote, useStore } from '../lib/store.tsx';

const names = new Intl.DisplayNames(undefined, { type: 'region' });
// Offered when the merchant has not restricted delivery countries.
const COMMON = ['AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'IN', 'GB', 'US', 'DE', 'FR', 'IT', 'ES', 'NL', 'RO', 'SG', 'AU', 'CA'];

function Address({ prefix, countries }: { prefix: string; countries: string[] }) {
  const f = (name: string, label: string, auto: string, required = true) => <Field label={label + (required ? '' : ' (optional)')} name={`${prefix}.${name}`} required={required} autoComplete={`${prefix} ${auto}`} />;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">{f('name', 'Full name', 'name')}</div>
      <div className="sm:col-span-2">{f('line1', 'Address', 'address-line1')}</div>
      <div className="sm:col-span-2">{f('line2', 'Apartment, building', 'address-line2', false)}</div>
      {f('city', 'City', 'address-level2')}{f('region', 'State / Emirate', 'address-level1', false)}{f('postcode', 'Postcode', 'postal-code', false)}
      <label className="field"><span>Country</span><select className="input" name={`${prefix}.country`} required autoComplete={`${prefix} country`} defaultValue={countries.length === 1 ? countries[0] : ''}>
        <option value="" disabled>Select</option>{countries.map((c) => <option key={c} value={c}>{names.of(c)}</option>)}</select></label>
      <div className="sm:col-span-2"><Field label="Phone" name={`${prefix}.phone`} type="tel" required minLength={6} autoComplete={`${prefix} tel`} /></div>
    </div>
  );
}

export default function Checkout() {
  const { cart, user } = useStore();
  const { settings, paymentsEnabled } = useCatalogue();
  const [shippingId, setShipping] = useState(settings.shippingMethods[0]?.id ?? null);
  const [code, setCode] = useState(''), [applied, setApplied] = useState<string | null>(null);
  const [sameBilling, setSame] = useState(true);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const { quote, error: quoteError, refresh } = useQuote(applied, shippingId);
  useEffect(() => { const back = () => setBusy(false); addEventListener('pageshow', back); return () => removeEventListener('pageshow', back); }, []);
  if (!cart.length) return <><Meta title="Checkout" /><Empty title="Your bag is empty"><Link to="/shop" className="btn">Shop everything</Link></Empty></>;

  const countries = settings.shippingCountries.length ? settings.shippingCountries : COMMON;
  const ready = Boolean(quote?.purchasable && paymentsEnabled);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ready || busy) return;
    const form = new FormData(e.currentTarget);
    const read = (prefix: string) => Object.fromEntries(['name', 'line1', 'line2', 'city', 'region', 'postcode', 'country', 'phone'].map((k) => [k, String(form.get(`${prefix}.${k}`) ?? '').trim() || undefined]));
    setBusy(true); setError('');
    try {
      const r = await api<{ url: string; number: string }>('/checkout', 'POST', {
        lines: cart, couponCode: applied, shippingId, email: form.get('email'), shippingAddress: read('shipping'), billingAddress: sameBilling ? null : read('billing'),
      });
      // Remembered so the bag is emptied only once the server reports this order as paid.
      write('untold.pendingOrder', r.number);
      location.assign(r.url);
    } catch (err) { setError((err as Error).message); setBusy(false); refresh(); }
  };
  const row = (label: string, value: string) => <p className="flex justify-between gap-4"><span>{label}</span><span className="tabular-nums">{value}</span></p>;

  return (
    <div className="shell pb-24 pt-36">
      <Meta title="Checkout" />
      <h1 className="display text-6xl sm:text-8xl">Checkout</h1>
      {!paymentsEnabled && <div className="mt-6"><Notice>Online payment is not open yet. No order can be placed and you will not be charged.</Notice></div>}
      <div className="mt-8 grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <form id="checkout" onSubmit={submit} className="grid content-start gap-10">
          <fieldset className="grid gap-4"><legend className="wide mb-3">Contact</legend><Field key={user?.id} label="Email" name="email" type="email" required autoComplete="email" defaultValue={user?.email} />{!user && <p className="text-xs opacity-65"><Link to="/account" className="link">Sign in</Link> to keep this order in your account.</p>}</fieldset>
          <fieldset><legend className="wide mb-3">Delivery address</legend><Address prefix="shipping" countries={countries} /></fieldset>
          <fieldset><legend className="wide mb-3">Billing address</legend>
            <label className="mb-4 flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-[#c9a24a]" checked={sameBilling} onChange={(e) => setSame(e.target.checked)} />Same as delivery address</label>
            {!sameBilling && <Address prefix="billing" countries={[...new Set([...countries, ...COMMON])]} />}</fieldset>
          <fieldset><legend className="wide mb-3">Delivery</legend>
            {settings.shippingMethods.length ? <div className="grid gap-2">{settings.shippingMethods.map((m) => (
              <label key={m.id} className="flex min-h-14 cursor-pointer items-center gap-3 border border-current/25 px-4 text-sm has-checked:border-current">
                <input type="radio" name="delivery" className="accent-[#c9a24a]" checked={shippingId === m.id} onChange={() => setShipping(m.id)} />
                <span className="flex-1">{m.name}{m.eta && <span className="block text-xs opacity-60">{m.eta}</span>}</span>
                <span>{money(m.price, settings.currency)}{m.freeOver !== null && <span className="block text-xs opacity-60">Free over {money(m.freeOver, settings.currency)}</span>}</span>
              </label>))}</div> : <p className="text-sm opacity-65">Delivery options will be published before sales open.</p>}
          </fieldset>
        </form>
        <aside className="h-fit border border-current/20 p-5 sm:p-6 lg:sticky lg:top-32">
          <h2 className="wide">Order summary</h2>
          {quote ? <BagLines lines={quote.lines} /> : <p className="py-4 text-sm opacity-60">{quoteError ?? 'Loading…'}</p>}
          <form className="my-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(code.trim().toUpperCase() || null); }}>
            <input className="input" placeholder="Discount code" aria-label="Discount code" value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn">Apply</button></form>
          {quote?.couponError && <div className="mb-3 flex items-center gap-3"><Notice tone="error">{quote.couponError}</Notice><button type="button" className="link text-xs" onClick={() => { setApplied(null); setCode(''); }}>Remove</button></div>}
          {quote && <div className="grid gap-2 border-t border-current/20 pt-4 text-sm">
            {row('Subtotal', money(quote.subtotal, quote.currency))}
            {quote.discount > 0 && row(`Discount (${quote.couponCode})`, `−${money(quote.discount, quote.currency)}`)}
            {row('Delivery', quote.shipping === null ? 'To be confirmed' : quote.shipping === 0 ? 'Free' : money(quote.shipping, quote.currency))}
            {row(quote.pricesIncludeTax ? `Includes ${quote.taxLabel}` : quote.taxLabel, quote.tax === null ? 'To be confirmed' : money(quote.tax, quote.currency))}
            <div className="mt-2 border-t border-current/20 pt-3 text-lg font-semibold">{row('Total', quote.total === null ? '—' : money(quote.total, quote.currency))}</div>
          </div>}
          {quote && quote.blockers.length > 0 && <ul className="mt-4 grid gap-1 text-xs text-gold" aria-live="polite">{quote.blockers.map((b) => <li key={b}>{b}</li>)}</ul>}
          {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
          <button form="checkout" className="btn btn-solid mt-5 w-full" disabled={!ready || busy}>{busy ? 'Opening secure payment…' : 'Continue to secure payment'}</button>
          <p className="mt-3 text-center text-xs opacity-55">Card details are entered on the payment provider’s page.</p>
        </aside>
      </div>
    </div>
  );
}
