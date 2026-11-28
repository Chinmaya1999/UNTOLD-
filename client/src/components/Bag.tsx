import { motion } from 'framer-motion';
import { Check, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import type { QuoteLine } from '../../../shared/types.ts';
import { money } from '../lib/format.ts';
import { useCatalogue, useQuote, useStore } from '../lib/store.tsx';
import { Quantity } from './Purchase.tsx';
import { Close, Img, Notice, Sheet } from './ui.tsx';

export function BagLines({ lines, onNavigate }: { lines: QuoteLine[]; onNavigate?: () => void }) {
  const { cart, update, remove } = useStore();
  const { products, settings } = useCatalogue();
  return (
    <ul className="divide-y divide-current/15">
      {cart.map((l, i) => {
        const q = lines.find((x) => x.slug === l.slug && x.colour === l.colour && x.size === l.size);
        const p = products.find((x) => x.slug === l.slug);
        const name = q?.name ?? p?.name ?? l.slug;
        return (
          <li key={`${l.slug}|${l.colour}|${l.size}`} className="flex gap-4 py-4">
            <Link to={`/product/${l.slug}?colour=${l.colour}`} onClick={onNavigate} className="plate h-28 w-22 shrink-0">{q?.image && <Img src={q.image} alt={name} sizes="90px" className="size-full object-contain" />}</Link>
            <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
              <div className="flex justify-between gap-3"><p className="font-medium">{name}</p><p className="shrink-0 tabular-nums">{q?.lineTotal != null ? money(q.lineTotal, settings.currency) : 'TBA'}</p></div>
              <p className="opacity-65">{q?.colourName ?? l.colour}{l.size ? ` · ${l.size}` : ''}</p>
              {p && (p.colours.length > 1 || p.sizes.length > 0) && (
                <div className="flex flex-wrap gap-2">
                  {p.colours.length > 1 && <select aria-label={`Colour for ${name}`} className="input !min-h-9 !w-auto !py-1 !text-xs" value={l.colour} onChange={(e) => update(i, { colour: e.target.value })}>{p.colours.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}</select>}
                  {p.sizes.length > 0 && <select aria-label={`Size for ${name}`} className="input !min-h-9 !w-auto !py-1 !text-xs" value={l.size} onChange={(e) => update(i, { size: e.target.value })}><option value="" disabled>Size</option>{p.sizes.map((s) => <option key={s}>{s}</option>)}</select>}
                </div>
              )}
              {q?.issue && <p className="text-xs text-gold">{q.issue}</p>}
              <div className="flex items-center justify-between">
                <Quantity value={l.qty} onChange={(qty) => update(i, { qty })} label={`Quantity of ${name}`} />
                <button type="button" onClick={() => remove(i)} className="grid size-11 place-items-center" aria-label={`Remove ${name}`}><Trash2 size={16} strokeWidth={1.4} /></button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function BagContents() {
  const { cart, count, open, justAdded } = useStore();
  const { quote, error } = useQuote();
  const close = () => open(null);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-current/15 px-5 py-3"><h2 className="wide">Your bag ({count})</h2><Close onClick={close} /></div>
      {justAdded && cart.some((l) => l.slug === justAdded) && (
        <motion.p role="status" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="shrink-0 overflow-hidden bg-bone text-sm text-ink">
          <span className="flex items-center gap-3 px-5 py-3"><motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2, type: 'spring' }}><Check size={16} /></motion.span>Added to your bag</span>
        </motion.p>
      )}
      <div className="flex-1 overflow-y-auto px-5">
        {!cart.length ? <div className="grid h-full place-content-center gap-4 text-center"><p className="editorial text-3xl">Your bag is waiting.</p><Link to="/shop" onClick={close} className="btn">Discover the collection</Link></div>
          : quote ? <BagLines lines={quote.lines} onNavigate={close} /> : <p className="py-8 text-sm opacity-60">{error ?? 'Loading your bag…'}</p>}
      </div>
      {cart.length > 0 && quote && (
        <div className="flex flex-col gap-3 border-t border-current/15 p-5">
          {error && <Notice tone="error">{error}</Notice>}
          <p className="flex justify-between text-sm"><span>Subtotal</span><span className="tabular-nums">{money(quote.subtotal, quote.currency)}</span></p>
          {quote.lines.some((l) => l.issue) && <p className="text-xs opacity-65">Pieces that cannot be bought yet are not included.</p>}
          <Link to="/checkout" onClick={close} className="btn btn-solid">Checkout</Link>
          <Link to="/cart" onClick={close} className="link text-center text-xs">View full bag</Link>
        </div>
      )}
    </div>
  );
}

export function BagDrawer() {
  const { panel, open } = useStore();
  return <Sheet open={panel === 'bag'} onClose={() => open(null)} label="Shopping bag" variant="drawer"><BagContents /></Sheet>;
}
