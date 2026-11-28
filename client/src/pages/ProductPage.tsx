import { Share2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import type { Product } from '../../../shared/types.ts';
import { Gallery } from '../components/Gallery.tsx';
import { ProductCard, WishButton } from '../components/ProductCard.tsx';
import { Purchase } from '../components/Purchase.tsx';
import { Empty, Img, Meta, Reveal } from '../components/ui.tsx';
import { firstImage, priceLabel, money } from '../lib/format.ts';
import { useStored } from '../lib/storage.ts';
import { useCatalogue } from '../lib/store.tsx';

const Section = ({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) => (
  <details open={open} className="group border-b border-current/20">
    <summary className="wide flex min-h-14 list-none items-center justify-between">{title}<span aria-hidden className="text-lg transition group-open:rotate-45">+</span></summary>
    <div className="whitespace-pre-line pb-5 text-sm leading-relaxed opacity-80">{children}</div>
  </details>
);

function Share({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="flex min-h-11 items-center gap-2 text-xs" onClick={async () => {
      try {
        if (navigator.share) await navigator.share({ title: `${name} — UNTOLD`, url: location.href });
        else { await navigator.clipboard.writeText(location.href); setCopied(true); }
      } catch { /* share sheet dismissed */ }
    }}><Share2 size={16} strokeWidth={1.4} /><span role="status">{copied ? 'Link copied' : 'Share'}</span></button>
  );
}

function Detail({ p }: { p: Product }) {
  const { settings, collections, content, products } = useCatalogue();
  const [params, setParams] = useSearchParams();
  const initial = (p.colours.find((c) => c.images.length) ?? p.colours[0])?.key;
  const colour = p.colours.find((c) => c.key === params.get('colour'))?.key ?? initial;
  const current = p.colours.find((c) => c.key === colour);
  const home = collections.find((c) => c.slug === p.collections[0]);
  const story = content.stories.items.find((s) => s.products.includes(p.slug));
  const [recent, setRecent] = useStored<string[]>('untold.recent', []);
  useEffect(() => { setRecent((r) => [p.slug, ...r.filter((s) => s !== p.slug)].slice(0, 9)); }, [p.slug, setRecent]);
  const bySlug = (s: string) => products.find((x) => x.slug === s);
  const related = products.filter((x) => x.slug !== p.slug && x.collections.some((c) => p.collections.includes(c)))
    .sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, 8);
  const seen = recent.filter((s) => s !== p.slug).map(bySlug).filter((x): x is Product => Boolean(x));
  const details: [string, string][] = ([['Fabric', p.composition], ['Weight', p.gsm ? `${p.gsm} GSM` : ''], ['Fit', p.fit], ['Colour', current?.name ?? ''], ['Style code', p.styleCode]] as [string, string][]).filter((d) => d[1]);
  const rail = (title: string, items: Product[]) => items.length > 0 && (
    <section className="py-12"><h2 className="display shell text-4xl sm:text-5xl">{title}</h2><div className="shell rail mt-6">{items.map((x) => <div key={x.slug} className="w-[62vw] sm:w-72"><ProductCard product={x} /></div>)}</div></section>
  );

  return (
    <>
      <Meta title={p.name} description={p.description || p.story} />
      <div className="shell grid gap-8 pt-32 lg:grid-cols-[minmax(0,1.6fr)_minmax(20rem,1fr)] lg:gap-14">
        <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <Gallery name={p.name} images={current?.images ?? []} hotspots={p.hotspots} spinFrames={p.spinFrames} video={p.video} fallback={firstImage(p)} colourName={current?.name ?? ''} />
        </div>
        <div className="flex min-w-0 flex-col gap-7 pb-10">
          <nav aria-label="Breadcrumb" className="wide opacity-60"><Link to="/shop">Shop</Link>{home && <> / <Link to={`/collections/${home.slug}`}>{home.name}</Link></>}</nav>
          <div>
            <h1 className="display text-5xl sm:text-6xl">{p.name}</h1>
            <p className="editorial mt-3 text-2xl">{priceLabel(p, settings.currency)}{p.price !== null && p.compareAtPrice !== null && p.compareAtPrice > p.price && <s className="ml-3 opacity-50">{money(p.compareAtPrice, settings.currency)}</s>}</p>
            {p.price !== null && settings.pricesIncludeTax && settings.taxRate ? <p className="text-xs opacity-60">Includes {settings.taxLabel}</p> : null}
          </div>
          {p.description && <p className="leading-relaxed opacity-85">{p.description}</p>}
          <Purchase key={p.slug} buyBar product={p} colour={colour} onColour={(c) => setParams({ colour: c }, { replace: true, preventScrollReset: true })} />
          <div className="flex items-center gap-4"><WishButton slug={p.slug} name={p.name} /><span className="text-xs">Wishlist</span><Share name={p.name} /></div>
          <div className="border-t border-current/20">
            <Section title="Details" open>{details.length ? <dl className="grid grid-cols-[7rem_1fr] gap-y-2">{details.map(([k, v]) => <div key={k} className="contents"><dt className="opacity-60">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl> : 'Specifications will be published before release.'}</Section>
            <Section title="Care">{p.care || 'Care instructions have not been published yet.'}</Section>
            <Section title="Delivery">{settings.shippingPolicy || 'Delivery information has not been published yet.'}</Section>
            <Section title="Returns">{settings.returnPolicy || 'The returns policy has not been published yet.'}</Section>
          </div>
        </div>
      </div>
      {(p.story || story) && (
        <section className="mt-12 bg-bone py-20 text-ink">
          <div className="shell grid items-center gap-10 md:grid-cols-2">
            <Reveal className="grid gap-5"><p className="wide">Behind the artwork{story ? ` — ${story.title}` : ''}</p><p className="editorial text-4xl sm:text-6xl">{p.story ? `“${p.story}”` : story!.body}</p>{p.story && story && <p className="max-w-md opacity-75">{story.body}</p>}{story && <Link to={`/stories#${story.slug}`} className="link text-sm">More stories</Link>}</Reveal>
            <Reveal delay={0.15}><div className="plate"><Img src={story?.images[0] ?? firstImage(p)} alt={`${p.name} artwork`} sizes="50vw" className="mx-auto max-h-[70svh] w-full object-contain" /></div></Reveal>
          </div>
        </section>
      )}
      {rail('You may also like', related)}
      {rail('Recently viewed', seen)}
    </>
  );
}

export default function ProductPage() {
  const { slug } = useParams();
  const p = useCatalogue().products.find((x) => x.slug === slug);
  return p ? <Detail key={p.slug} p={p} /> : <Empty title="Not found"><p className="opacity-70">This piece is not available.</p><Link to="/shop" className="btn">Shop everything</Link></Empty>;
}
