import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Product } from '../../../shared/types.ts';
import { Img, Meta, Notice } from '../components/ui.tsx';
import { api } from '../lib/api.ts';
import { firstImage, money, priceLabel } from '../lib/format.ts';
import { useCatalogue, useStore } from '../lib/store.tsx';

interface Pick { slug: string; colour: string }
const SLOTS = [
  { id: 'head', label: 'Headwear', test: (p: Product) => p.category === 'Caps' },
  { id: 'top', label: 'Top', test: (p: Product) => ['T-Shirts', 'Hoodies', 'Sweatshirts', 'Outerwear'].includes(p.category) },
  { id: 'set', label: 'Complete sets', test: (p: Product) => p.category === 'Sets' },
] as const;

export default function Studio() {
  const { products, settings } = useCatalogue();
  const { user, add } = useStore();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<(typeof SLOTS)[number]['id']>('top');
  const [look, setLook] = useState<Record<string, Pick>>(() => {
    const out: Record<string, Pick> = {};
    for (const part of (params.get('look') ?? '').split(',')) {
      const [slug, colour] = part.split(':');
      const p = products.find((x) => x.slug === slug);
      const slot = p && SLOTS.find((s) => s.test(p));
      if (p && slot) out[slot.id] = { slug, colour };
    }
    return out;
  });
  const [message, setMessage] = useState('');
  const chosen = SLOTS.flatMap((s) => { const pick = look[s.id]; const p = pick && products.find((x) => x.slug === pick.slug); return p ? [{ slot: s.id, p, colour: p.colours.find((c) => c.key === pick.colour) ?? p.colours[0] }] : []; });
  const total = chosen.every((c) => c.p.price !== null) ? chosen.reduce((s, c) => s + c.p.price!, 0) : null;
  // A set is a whole outfit, so it replaces separate tops and the reverse.
  const choose = (slot: string, p: Product) => setLook((l) => {
    const next = { ...l, [slot]: { slug: p.slug, colour: (p.colours.find((c) => c.images.length) ?? p.colours[0]).key } };
    if (slot === 'set') { delete next.top; delete next.head; } else delete next.set;
    return next;
  });
  const options = products.filter(SLOTS.find((s) => s.id === tab)!.test);

  return (
    <div className="shell pb-24 pt-36">
      <Meta title="Studio" description="Build your own UNTOLD look." />
      <h1 className="display text-6xl sm:text-8xl">Build your look</h1>
      <p className="mt-3 max-w-xl text-sm opacity-70">Compare pieces side by side on one board. Images are shown as in the catalogue and are not a try-on.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:gap-8">
        <section aria-label="Your look" className="min-w-0 md:sticky md:top-24 md:self-start">
          <div className="plate flex min-h-60 flex-col items-center justify-center gap-2 p-4 md:min-h-[30rem]">
            {!chosen.length && <p className="editorial text-center text-3xl">Pick a piece to begin.</p>}
            <AnimatePresence mode="popLayout">{chosen.map((c) => (
              <motion.figure key={`${c.p.slug}-${c.colour.key}`} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} className={`w-full ${c.slot === 'head' ? 'h-24 md:h-40' : 'h-56 md:h-[24rem]'}`}>
                {c.colour.images[0] ? <Img src={c.colour.images[0].url} alt={`${c.p.name}, ${c.colour.name}`} sizes="50vw" className="size-full object-contain" /> : <p className="grid size-full place-content-center text-sm">{c.p.name} — {c.colour.name} not yet pictured</p>}
              </motion.figure>))}</AnimatePresence>
          </div>
          {chosen.length > 0 && <>
            <ul className="mt-4 divide-y divide-current/20 border-y border-current/20">{chosen.map((c) => (
              <li key={c.slot} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <div className="min-w-40 flex-1"><Link to={`/product/${c.p.slug}?colour=${c.colour.key}`} className="link">{c.p.name}</Link><p className="opacity-60">{priceLabel(c.p, settings.currency)}</p></div>
                {c.p.colours.length > 1 && <select className="input !w-auto" aria-label={`Colour for ${c.p.name}`} value={c.colour.key} onChange={(e) => setLook((l) => ({ ...l, [c.slot]: { slug: c.p.slug, colour: e.target.value } }))}>{c.p.colours.map((x) => <option key={x.key} value={x.key}>{x.name}</option>)}</select>}
                <button type="button" className="link min-h-11" onClick={() => setLook(({ [c.slot]: _, ...rest }) => rest)}>Remove</button>
              </li>))}</ul>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="mr-auto">{total === null ? 'Total to be announced' : money(total, settings.currency)}</p>
              <button type="button" className="btn" onClick={async () => {
                if (!user) return setMessage('Sign in to save looks.');
                try { await api('/me/looks', 'POST', { name: chosen.map((c) => c.colour.name).join(' + ').slice(0, 60), items: chosen.map((c) => ({ slug: c.p.slug, colour: c.colour.key })) }); setMessage('Saved to your account.'); }
                catch (e) { setMessage((e as Error).message); }
              }}>Save look</button>
              <button type="button" className="btn btn-solid" onClick={() => { const sized = chosen.filter((c) => !c.p.sizes.length); sized.forEach((c) => add({ slug: c.p.slug, colour: c.colour.key, size: '', qty: 1 })); const need = chosen.filter((c) => c.p.sizes.length); setMessage(need.length ? `Choose a size on the product page for: ${need.map((c) => c.p.name).join(', ')}.` : ''); }}>Add to bag</button>
            </div>
            {message && <div className="mt-3"><Notice>{message}{!user && message.startsWith('Sign') && <> <Link to="/account" className="link">Sign in</Link></>}</Notice></div>}
          </>}
        </section>
        <section aria-label="Pieces" className="min-w-0">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Category">{SLOTS.map((s) => <button key={s.id} type="button" aria-pressed={tab === s.id} onClick={() => setTab(s.id)} className={`wide min-h-11 border px-4 ${tab === s.id ? 'bg-bone text-ink' : 'border-current/30'}`}>{s.label}</button>)}</div>
          <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-3 lg:grid-cols-4">{options.map((p) => (
            <li key={p.slug}><button type="button" onClick={() => choose(tab, p)} aria-pressed={look[tab]?.slug === p.slug} className={`grid w-full gap-1 border-2 text-left ${look[tab]?.slug === p.slug ? 'border-gold' : 'border-transparent'}`}>
              <span className="plate block aspect-[4/5]"><Img src={firstImage(p)} alt="" sizes="20vw" className="size-full object-contain" /></span><span className="px-1 pb-1 text-xs">{p.name}</span></button></li>))}</ul>
        </section>
      </div>
    </div>
  );
}
