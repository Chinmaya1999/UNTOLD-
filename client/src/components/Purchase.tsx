import { Minus, Plus, Ruler } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { priceLabel } from '../lib/format.ts';
import type { Product } from '../../../shared/types.ts';
import { useCatalogue, useStore } from '../lib/store.tsx';
import { Close, Notice, Sheet } from './ui.tsx';

/** True once the element is outside the viewport, above or below. */
function useOffscreen(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (!enabled || !ref.current) return;
    const watcher = new IntersectionObserver(([e]) => setOff(!e.isIntersecting));
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, [enabled]);
  return [ref, off] as const;
}

export function Quantity({ value, max = 20, onChange, label = 'Quantity' }: { value: number; max?: number; onChange: (n: number) => void; label?: string }) {
  return (
    <div className="inline-flex items-center border border-current/30" role="group" aria-label={label}>
      <button type="button" className="grid size-11 place-items-center" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity"><Minus size={14} /></button>
      <output className="w-8 text-center text-sm tabular-nums">{value}</output>
      <button type="button" className="grid size-11 place-items-center" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity"><Plus size={14} /></button>
    </div>
  );
}

export function SizeGuide({ category }: { category: string }) {
  const { settings } = useCatalogue();
  const [open, setOpen] = useState(false);
  const guide = settings.sizeGuide.find((g) => g.category.toLowerCase() === category.toLowerCase());
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="link inline-flex items-center gap-2 text-xs"><Ruler size={14} />Size guide</button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Size guide">
        <div className="p-6">
          <div className="flex items-center justify-between"><h2 className="display text-3xl">Size guide</h2><Close onClick={() => setOpen(false)} /></div>
          {guide ? (
            <div className="overflow-x-auto"><table className="mt-6 w-full text-left text-sm"><caption className="mb-2 text-left opacity-60">{guide.category} · measurements in {guide.unit}</caption>
              <thead><tr>{guide.columns.map((c, i) => <th key={i} scope="col" className="border-b border-current/30 py-2 pr-4">{c}</th>)}</tr></thead>
              <tbody>{guide.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className="border-b border-current/10 py-2 pr-4">{v}</td>)}</tr>)}</tbody>
            </table></div>
          ) : <p className="mt-6 opacity-70">Measurements for {category.toLowerCase()} have not been published yet.</p>}
        </div>
      </Sheet>
    </>
  );
}

/** Colour, size, quantity and add-to-bag. Used by the product page and quick view. */
export function Purchase({ product: p, colour, onColour, buyBar = false }: { product: Product; colour: string; onColour: (key: string) => void; buyBar?: boolean }) {
  const { add, open } = useStore();
  const { settings } = useCatalogue();
  const [actions, actionsHidden] = useOffscreen(buyBar);
  const sizes = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [prompt, setPrompt] = useState(false);
  const onSale = p.price !== null && p.variants.length > 0;
  const stockFor = (s: string) => p.variants.find((v) => v.colour === colour && v.size === s)?.stock ?? 0;
  const stock = size ? stockFor(size) : null;
  const colourOut = onSale && p.sizes.every((s) => stockFor(s) === 0);
  const current = p.colours.find((c) => c.key === colour);
  // Keep the chosen size across colour changes only while that variant exists in stock.
  useEffect(() => { if (size && onSale && stockFor(size) === 0) setSize(''); setQty(1); }, [colour]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (buyNow: boolean) => {
    if (p.sizes.length && !size) {
      setPrompt(true);
      sizes.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    add({ slug: p.slug, colour, size, qty });
    if (buyNow) { open(null); navigate('/checkout'); }
  };

  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="wide mb-2">Colour — {current?.name}</legend>
        <div className="flex flex-wrap gap-1">
          {p.colours.map((c) => (
            <button key={c.key} type="button" onClick={() => onColour(c.key)} aria-pressed={c.key === colour} aria-label={c.name} title={c.name} className={`grid size-11 place-items-center border ${c.key === colour ? 'border-current' : 'border-transparent'}`}>
              <span className="size-7 rounded-full ring-1 ring-current/30" style={{ background: c.hex }} />
            </button>
          ))}
        </div>
      </fieldset>
      <div ref={sizes}>
        <div className="mb-2 flex items-center justify-between"><span className="wide" id={`size-${p.slug}`}>Size</span><SizeGuide category={p.category} /></div>
        {p.sizes.length ? (
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby={`size-${p.slug}`}>
            {p.sizes.map((s) => {
              const out = onSale && stockFor(s) === 0;
              return <button key={s} type="button" disabled={out} onClick={() => { setSize(s); setPrompt(false); setQty(1); }} aria-pressed={s === size} aria-label={out ? `${s}, sold out` : s}
                className={`min-h-11 min-w-14 border px-3 text-sm ${s === size ? 'border-current bg-current/10' : 'border-current/30'} ${out ? 'line-through opacity-35' : ''}`}>{s}</button>;
            })}
          </div>
        ) : <p className="text-sm opacity-65">Sizes will be announced.</p>}
        {prompt && <div className="mt-3"><Notice tone="error">Choose a size first.</Notice></div>}
      </div>
      <p className="text-sm" role="status">
        {!onSale ? <span className="opacity-70">Not yet on sale. You can keep it in your bag until it is released.</span>
          : colourOut ? 'Sold out in this colour.' : stock === null ? 'Select a size to see availability.' : stock === 0 ? 'Sold out.' : stock <= 3 ? `Only ${stock} left.` : 'In stock.'}
      </p>
      <div ref={actions} className="flex flex-wrap gap-3">
        <Quantity value={qty} max={Math.min(stock || 20, 20)} onChange={setQty} />
        <button type="button" className="btn btn-solid min-w-44 flex-1" disabled={colourOut} onClick={() => submit(false)}>{colourOut ? 'Sold out' : 'Add to bag'}</button>
        {onSale && !colourOut && <button type="button" className="btn w-full" onClick={() => submit(true)}>Buy now</button>}
      </div>
      {buyBar && createPortal(
        <div inert={!actionsHidden} className={`tabbar fixed inset-x-0 bottom-0 z-40 border-t border-bone/15 bg-ink/95 backdrop-blur-sm transition-transform duration-500 ease-out-expo lg:hidden ${actionsHidden ? '' : 'translate-y-full'}`}>
          <div className="shell flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{p.name}</p>
              <p className="truncate text-xs opacity-65">{priceLabel(p, settings.currency)} · {current?.name}{size ? ` · ${size}` : ''}</p>
            </div>
            <button type="button" className="btn btn-solid shrink-0 !px-5" disabled={colourOut} onClick={() => submit(false)}>{colourOut ? 'Sold out' : p.sizes.length && !size ? 'Choose size' : 'Add to bag'}</button>
          </div>
        </div>, document.body)}
    </div>
  );
}
