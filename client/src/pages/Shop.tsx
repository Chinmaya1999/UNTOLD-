import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Product } from '../../../shared/types.ts';
import { ProductGrid } from '../components/ProductCard.tsx';
import { Close, Meta, Sheet, SplitText } from '../components/ui.tsx';
import { availability, money } from '../lib/format.ts';
import { matches } from '../lib/search.ts';
import { useCatalogue } from '../lib/store.tsx';

const unique = (v: string[]) => [...new Set(v.filter(Boolean))].sort();

export default function Shop() {
  const { products, collections, settings } = useCatalogue();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const q = params.get('q') ?? '', isNew = params.get('new') === '1', sort = params.get('sort') ?? 'featured', max = Number(params.get('max')) || null;

  const facets: { key: string; label: string; options: [string, string][]; test: (p: Product, v: string) => boolean }[] = [
    { key: 'collection', label: 'Collection', options: collections.map((c) => [c.slug, c.name]), test: (p, v) => p.collections.includes(v) },
    { key: 'category', label: 'Category', options: unique(products.map((p) => p.category)).map((v) => [v, v]), test: (p, v) => p.category === v },
    { key: 'colour', label: 'Colour', options: unique(products.flatMap((p) => p.colours.map((c) => c.name))).map((v) => [v, v]), test: (p, v) => p.colours.some((c) => c.name === v) },
    { key: 'size', label: 'Size', options: unique(products.flatMap((p) => p.sizes)).map((v) => [v, v]), test: (p, v) => p.sizes.includes(v) },
    { key: 'fit', label: 'Fit', options: unique(products.map((p) => p.fit)).map((v) => [v, v]), test: (p, v) => p.fit === v },
    { key: 'availability', label: 'Availability', options: unique(products.map(availability)).map((v) => [v, v]), test: (p, v) => availability(p) === v },
  ];
  const prices = products.flatMap((p) => (p.price === null ? [] : [p.price]));
  const ceiling = prices.length ? Math.max(...prices) : null;

  const results = products.filter((p) =>
    (!q || matches(p, q, collections)) && (!isNew || p.newArrival) && (max === null || (p.price !== null && p.price <= max)) &&
    facets.every((f) => { const chosen = params.getAll(f.key); return !chosen.length || chosen.some((v) => f.test(p, v)); }));
  const sorted = [...results].sort((a, b) =>
    sort === 'name' ? a.name.localeCompare(b.name)
      : sort === 'low' ? (a.price ?? Infinity) - (b.price ?? Infinity)
        : sort === 'high' ? (b.price ?? -1) - (a.price ?? -1) : a.sort - b.sort);

  const change = (fn: (n: URLSearchParams) => void) => { const n = new URLSearchParams(params); fn(n); setParams(n, { replace: true, preventScrollReset: true }); };
  const toggle = (key: string, v: string) => change((n) => { const all = n.getAll(key); n.delete(key); (all.includes(v) ? all.filter((x) => x !== v) : [...all, v]).forEach((x) => n.append(key, x)); });
  const active = facets.flatMap((f) => params.getAll(f.key).map((v) => ({ key: f.key, v, label: f.options.find((o) => o[0] === v)?.[1] ?? v })));

  return (
    <div className="shell pb-24 pt-28 md:pt-36">
      <Meta title={isNew ? 'New Arrivals' : 'Shop'} />
      <SplitText key={isNew ? 'n' : 's'} as="h1" text={isNew ? 'New arrivals' : q ? `“${q}”` : 'Shop everything'} className="display text-5xl sm:text-8xl lg:text-9xl" />
      <div className="sticky top-16 z-30 -mx-2 mt-5 md:mt-8 flex flex-wrap items-center justify-between gap-3 bg-ink/95 px-2 py-3">
        <button type="button" className="btn" onClick={() => setOpen(true)}><SlidersHorizontal size={14} />Filters{active.length ? ` (${active.length})` : ''}</button>
        <p className="wide opacity-60" role="status">{sorted.length} pieces</p>
        <label className="flex items-center gap-2 text-xs"><span className="max-sm:sr-only">Sort</span>
          <select className="input !w-auto !text-sm" value={sort} onChange={(e) => change((n) => n.set('sort', e.target.value))}><option value="featured">Curated</option><option value="name">Name</option>{ceiling !== null && <><option value="low">Price: low to high</option><option value="high">Price: high to low</option></>}</select></label>
      </div>
      {(active.length > 0 || q || max !== null) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {active.map((a) => <button key={a.key + a.v} type="button" onClick={() => toggle(a.key, a.v)} className="min-h-9 border border-current/30 px-3 text-xs" aria-label={`Remove filter ${a.label}`}>{a.label} ×</button>)}
          <button type="button" className="link text-xs" onClick={() => setParams(isNew ? { new: '1' } : {})}>Clear all</button>
        </div>
      )}
      <div className="mt-8">{sorted.length ? <ProductGrid products={sorted} /> : <p className="editorial py-24 text-center text-4xl">Nothing matches those filters.</p>}</div>

      <Sheet open={open} onClose={() => setOpen(false)} label="Filters" variant="drawer">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-current/15 px-5 py-3"><h2 className="wide">Filters</h2><Close onClick={() => setOpen(false)} /></div>
          <div className="flex-1 overflow-y-auto px-5">
            {facets.map((f) => (
              <details key={f.key} open={f.key === 'collection' || params.has(f.key)} className="border-b border-current/15">
                <summary className="wide flex min-h-12 items-center">{f.label}</summary>
                <div className="grid gap-1 pb-4">
                  {f.options.length ? f.options.map(([v, label]) => <label key={v} className="flex min-h-9 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-[#c9a24a]" checked={params.getAll(f.key).includes(v)} onChange={() => toggle(f.key, v)} />{label}</label>)
                    : <p className="text-sm opacity-55">Not yet announced.</p>}
                </div>
              </details>
            ))}
            <div className="py-4">
              <p className="wide mb-2">Price</p>
              {ceiling === null ? <p className="text-sm opacity-55">Prices have not been announced.</p> : (
                <label className="grid gap-2 text-sm">Up to {money(max ?? ceiling, settings.currency)}
                  <input type="range" className="accent-[#c9a24a]" min={Math.min(...prices)} max={ceiling} step={100} value={max ?? ceiling} onChange={(e) => change((n) => { if (Number(e.target.value) >= ceiling) n.delete('max'); else n.set('max', e.target.value); })} /></label>
              )}
            </div>
          </div>
          <div className="border-t border-current/15 p-5"><button type="button" className="btn btn-solid w-full" onClick={() => setOpen(false)}>Show {sorted.length} pieces</button></div>
        </div>
      </Sheet>
    </div>
  );
}
