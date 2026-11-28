import { Search as SearchIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { firstImage, priceLabel } from '../lib/format.ts';
import { matches } from '../lib/search.ts';
import { useStored } from '../lib/storage.ts';
import { useCatalogue, useStore } from '../lib/store.tsx';
import { Close, Img, Sheet } from './ui.tsx';

function SearchPanel() {
  const { open } = useStore();
  const { products, collections, settings } = useCatalogue();
  const [q, setQ] = useState('');
  const [recent, setRecent] = useStored<string[]>('untold.searches', []);
  const navigate = useNavigate();
  const results = useMemo(() => (q.trim() ? products.filter((p) => matches(p, q, collections)) : []), [q, products, collections]);
  const found = q.trim() ? collections.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())) : [];
  const suggestions = useMemo(() => [...new Set(products.map((p) => p.category))].filter(Boolean).concat('Black', 'Resonance', 'Soul'), [products]);
  const remember = () => { const term = q.trim(); if (term) setRecent((r) => [term, ...r.filter((x) => x !== term)].slice(0, 6)); };
  const close = () => { remember(); open(null); };
  return (
    <div className="shell flex h-full flex-col overflow-y-auto pb-16">
      <div className="flex justify-end py-3"><Close onClick={close} /></div>
      <form role="search" className="flex items-center gap-4 border-b border-current/30" onSubmit={(e) => { e.preventDefault(); close(); navigate(`/shop?q=${encodeURIComponent(q.trim())}`); }}>
        <SearchIcon size={22} strokeWidth={1.4} />
        <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products and collections" placeholder="Search pieces, colours, collections" className="display w-full min-w-0 bg-transparent py-3 text-3xl outline-none placeholder:opacity-30 sm:text-6xl" />
      </form>
      {!q.trim() ? (
        <div className="mt-10 grid gap-10 sm:grid-cols-2">
          <div><h2 className="wide mb-4 opacity-60">Suggestions</h2><div className="flex flex-wrap gap-2">{suggestions.map((s) => <button key={s} type="button" className="min-h-11 border border-current/30 px-4 text-sm" onClick={() => setQ(s)}>{s}</button>)}</div></div>
          {recent.length > 0 && <div><div className="mb-4 flex items-center justify-between"><h2 className="wide opacity-60">Recent</h2><button type="button" className="link text-xs" onClick={() => setRecent([])}>Clear</button></div>
            <ul>{recent.map((r) => <li key={r}><button type="button" className="editorial py-1 text-2xl" onClick={() => setQ(r)}>{r}</button></li>)}</ul></div>}
        </div>
      ) : (
        <div className="mt-8" aria-live="polite">
          <p className="wide mb-5 opacity-60">{results.length} {results.length === 1 ? 'piece' : 'pieces'}</p>
          {found.length > 0 && <div className="mb-8 flex flex-wrap gap-3">{found.map((c) => <Link key={c.slug} to={`/collections/${c.slug}`} onClick={close} className="btn">{c.name}</Link>)}</div>}
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
            {results.slice(0, 24).map((p) => (
              <li key={p.slug}><Link to={`/product/${p.slug}`} onClick={close} className="grid gap-2">
                <span className="plate block aspect-[4/5]"><Img src={firstImage(p)} alt="" className="size-full object-contain" /></span>
                <span className="text-sm">{p.name}</span><span className="text-xs opacity-60">{priceLabel(p, settings.currency)}</span>
              </Link></li>
            ))}
          </ul>
          {!results.length && !found.length && <p className="editorial text-3xl">Nothing yet for “{q}”. Try a colour or a category.</p>}
        </div>
      )}
    </div>
  );
}
export function SearchOverlay() {
  const { panel, open } = useStore();
  return <Sheet open={panel === 'search'} onClose={() => open(null)} label="Search" variant="full"><SearchPanel /></Sheet>;
}
