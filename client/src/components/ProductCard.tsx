import { Eye, Heart } from 'lucide-react';
import { createContext, useContext, useState } from 'react';
import { Link } from 'react-router';
import type { Product } from '../../../shared/types.ts';
import { availability, priceLabel } from '../lib/format.ts';
import { useCatalogue, useStore } from '../lib/store.tsx';
import { Img } from './ui.tsx';

export const QuickViewContext = createContext<(p: Product, colour?: string) => void>(() => {});

export function WishButton({ slug, name, className = '' }: { slug: string; name: string; className?: string }) {
  const { wishlist, toggleWish } = useStore();
  const on = wishlist.includes(slug);
  return (
    <button type="button" onClick={() => toggleWish(slug)} aria-pressed={on} aria-label={on ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`} className={`grid size-11 place-items-center ${className}`}>
      <Heart size={18} strokeWidth={1.4} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

export function ProductCard({ product: p, ratio = 'aspect-[4/5]', eager }: { product: Product; ratio?: string; eager?: boolean }) {
  const { settings } = useCatalogue();
  const quickView = useContext(QuickViewContext);
  const [colourKey, setColour] = useState(() => (p.colours.find((c) => c.images.length) ?? p.colours[0])?.key);
  const colour = p.colours.find((c) => c.key === colourKey);
  const shown = colour?.images.length ? colour : p.colours.find((c) => c.images.length);
  const [front, back] = shown?.images ?? [];
  const to = `/product/${p.slug}?colour=${colourKey}`;
  return (
    <article className="group relative flex min-w-0 flex-col gap-3">
      <div className={`plate relative overflow-hidden ${ratio}`}>
        <Link to={to} className="absolute inset-0" aria-label={p.name}>
          {front && <Img src={front.url} alt="" eager={eager} className={`absolute inset-0 size-full object-contain p-2 transition duration-700 ease-out-expo group-hover:scale-[1.04] ${back ? 'group-hover:opacity-0' : ''}`} />}
          {back && <Img src={back.url} alt="" className="absolute inset-0 size-full object-contain p-2 opacity-0 transition duration-700 ease-out-expo group-hover:scale-[1.04] group-hover:opacity-100" />}
        </Link>
        {p.newArrival && <span className="wide pointer-events-none absolute left-3 top-3">New</span>}
        {p.memberOnly && <span className="wide pointer-events-none absolute bottom-3 left-3">Society</span>}
        {colour && !colour.images.length && <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-ink/85 p-2 pr-14 text-xs text-bone">{colour.name}: not yet pictured</span>}
        <WishButton slug={p.slug} name={p.name} className="absolute right-0 top-0" />
        <button type="button" onClick={() => quickView(p, colourKey)} className="absolute bottom-2 right-2 grid size-10 place-items-center bg-ink text-bone transition focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100" aria-label={`Quick view ${p.name}`}>
          <Eye size={17} strokeWidth={1.4} />
        </button>
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium leading-snug"><Link to={to}>{p.name}</Link></h3>
        <p className="text-xs opacity-65">{priceLabel(p, settings.currency)}{p.price !== null && availability(p) !== 'In stock' ? ` · ${availability(p)}` : ''}</p>
        {p.colours.length > 1 && (
          <div className="flex flex-wrap" role="group" aria-label="Colours">
            {p.colours.map((c) => (
              <button key={c.key} type="button" onClick={() => setColour(c.key)} aria-label={c.name} aria-pressed={c.key === colourKey} title={c.name} className="grid size-7 place-items-center pointer-coarse:size-9">
                <span className={`size-3.5 rounded-full ring-1 ring-current/30 ${c.key === colourKey ? 'outline outline-1 outline-offset-2' : ''}`} style={{ background: c.hex }} />
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

export const ProductGrid = ({ products, className = 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4' }: { products: Product[]; className?: string }) =>
  <div className={`grid gap-x-3 gap-y-10 sm:gap-x-5 ${className}`}>{products.map((p, i) => <ProductCard key={p.slug} product={p} eager={i < 2} />)}</div>;
