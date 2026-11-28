import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import type { Product } from '../../../shared/types.ts';
import { firstImage, priceLabel } from '../lib/format.ts';
import { useCatalogue, useStore } from '../lib/store.tsx';
import { Purchase } from './Purchase.tsx';
import { Close, Img, Sheet } from './ui.tsx';

function Body({ product: p, initial, onClose }: { product: Product; initial?: string; onClose: () => void }) {
  const { settings } = useCatalogue();
  const [colour, setColour] = useState(initial ?? p.colours[0]?.key);
  const [view, setView] = useState(0);
  const images = p.colours.find((c) => c.key === colour)?.images ?? [];
  const shown = images[view] ?? images[0];
  return (
    <div className="grid md:grid-cols-2">
      <div className="plate relative min-h-80">
        <Img key={shown?.url ?? 'fallback'} src={shown?.url ?? firstImage(p)} alt={shown ? `${p.name}, ${shown.view}` : p.name} sizes="50vw" className={`size-full max-h-[70dvh] object-contain p-4 ${shown ? '' : 'opacity-25'}`} />
        {!shown && <p className="absolute inset-0 grid place-content-center text-center text-sm">This colourway has not been pictured yet.</p>}
        {images.length > 1 && <div className="absolute inset-x-0 bottom-2 flex justify-center gap-2">{images.map((im, i) => <button key={im.url} type="button" aria-pressed={i === view} onClick={() => setView(i)} className={`min-h-9 border border-ink px-3 text-xs ${i === view ? 'bg-ink text-bone' : 'bg-plate'}`}>{im.view}</button>)}</div>}
      </div>
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4"><div><h2 className="display text-3xl">{p.name}</h2><p className="mt-2 text-sm opacity-70">{priceLabel(p, settings.currency)}</p></div><Close onClick={onClose} /></div>
        <Purchase product={p} colour={colour} onColour={(c) => { setColour(c); setView(0); }} />
        <Link to={`/product/${p.slug}?colour=${colour}`} onClick={onClose} className="link text-sm">View the full story</Link>
      </div>
    </div>
  );
}

export function QuickView({ item, onClose }: { item: { product: Product; colour?: string } | null; onClose: () => void }) {
  const { panel } = useStore();
  const { pathname } = useLocation();
  // Close when the bag opens (item added) or the visitor navigates.
  useEffect(() => { if (item) onClose(); }, [panel === 'bag', pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Sheet open={Boolean(item)} onClose={onClose} label="Quick view">{item && <Body key={item.product.slug} product={item.product} initial={item.colour} onClose={onClose} />}</Sheet>;
}
