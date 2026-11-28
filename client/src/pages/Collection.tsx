import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useRef, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router';
import type { Collection as C, Product } from '../../../shared/types.ts';
import { ProductCard, ProductGrid } from '../components/ProductCard.tsx';
import { Empty, Img, Meta, Parallax, Reveal, SplitText } from '../components/ui.tsx';
import { firstImage, priceLabel } from '../lib/format.ts';
import { orderIn } from '../lib/search.ts';
import { useCatalogue } from '../lib/store.tsx';

type Props = { c: C; items: Product[] };
const images = (p: Product) => p.colours.flatMap((x) => x.images);

function PieceLink({ p, className = '' }: { p: Product; className?: string }) {
  const { settings } = useCatalogue();
  return <Link to={`/product/${p.slug}`} className={`group grid gap-1 ${className}`}><span className="editorial text-3xl group-hover:underline sm:text-4xl">{p.name}</span><span className="text-xs opacity-65">{priceLabel(p, settings.currency)}</span></Link>;
}

/** Basics: quiet gallery, one piece at a time with generous space. */
function Minimal({ items }: Props) {
  return <div className="shell grid gap-16 py-14 md:gap-32 md:py-24">{items.map((p, i) => (
    <Reveal key={p.slug} className={`grid items-end gap-6 md:grid-cols-12 ${i % 2 ? 'md:[&>*:first-child]:order-2' : ''}`}>
      <Link to={`/product/${p.slug}`} className="plate md:col-span-7" aria-label={p.name}><Img src={firstImage(p)} alt={p.name} sizes="60vw" className="mx-auto h-[52svh] w-full object-contain p-4 md:h-[70svh] md:p-6" /></Link>
      <div className="grid gap-5 md:col-span-4 md:col-start-auto md:px-6"><PieceLink p={p} /><p className="text-sm leading-relaxed opacity-75">{p.description}</p>
        <div className="flex gap-2">{images(p).slice(1, 4).map((im) => <div key={im.url} className="plate size-24"><Img src={im.url} alt={`${p.name}, ${im.view}`} sizes="96px" className="size-full object-contain" /></div>)}</div></div>
    </Reveal>
  ))}</div>;
}

/** Basic Plus: choose a piece from the index and see it large, with its palette. */
function Elevated({ c, items }: Props) {
  const [active, setActive] = useState(0);
  const [view, setView] = useState(0);
  const p = items[active];
  const shots = images(p);
  const shot = shots[view % shots.length];
  return (
    <>
      <div className="shell grid gap-8 py-20 lg:grid-cols-[1fr_1.3fr]">
        <ol className="order-2 divide-y divide-current/20 border-y border-current/20 lg:order-1 lg:self-center">{items.map((x, i) => (
          <li key={x.slug}><button type="button" aria-pressed={i === active} onClick={() => { setActive(i); setView(0); }} onPointerEnter={(e) => { if (e.pointerType === 'mouse') { setActive(i); setView(0); } }} className={`flex w-full items-baseline gap-4 py-4 text-left transition ${i === active ? '' : 'opacity-45'}`}>
            <span className="wide" style={{ color: c.theme.accent }}>{String(i + 1).padStart(2, '0')}</span><span className="display text-3xl sm:text-4xl">{x.name}</span></button></li>
        ))}</ol>
        <div className="order-1 lg:sticky lg:top-24 lg:order-2 lg:self-start">
          <button type="button" className="plate relative block h-[52svh] w-full overflow-hidden md:h-[62svh]" onClick={() => setView((v) => v + 1)} aria-label={`Next view of ${p.name}`}>
            <AnimatePresence mode="popLayout"><motion.div key={shot.url} className="absolute inset-0" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}><Img src={shot.url} alt={`${p.name}, ${shot.view}`} sizes="55vw" className="size-full object-contain" /></motion.div></AnimatePresence>
          </button>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div className="grid gap-2"><PieceLink p={p} /><p className="text-xs opacity-70">{[p.composition, p.gsm && `${p.gsm} GSM`].filter(Boolean).join(' · ')}</p></div>
            <ul className="flex gap-2" aria-label="Colour palette">{p.colours.map((x) => <li key={x.key} title={x.name} className="size-7 rounded-full ring-1 ring-current/30" style={{ background: x.hex }}><span className="sr-only">{x.name}</span></li>)}</ul>
          </div>
        </div>
      </div>
      <div className="shell pb-24"><ProductGrid products={items} /></div>
    </>
  );
}

/** Joy: the words are the composition. */
function Typographic({ c, items }: Props) {
  return <div className="overflow-hidden py-10">{items.map((p, i) => {
    const shots = images(p).slice(0, 3);
    return (
      <section key={p.slug} className="relative border-t border-current/15 py-16">
        <motion.p aria-hidden initial={{ x: i % 2 ? '12%' : '-12%' }} whileInView={{ x: '0%' }} viewport={{ once: true }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }} className={`display whitespace-nowrap text-[clamp(5rem,17vw,17rem)] opacity-[0.09] ${i % 2 ? 'text-right' : ''}`}>{p.name.replace(/ (T-Shirt|Hoodie|Sweatshirt|Set)$/, '')}</motion.p>
        <div className="shell -mt-[clamp(2.5rem,8vw,8rem)] grid items-end gap-6 md:grid-cols-12">
          <div className={`grid gap-4 md:col-span-4 ${i % 2 ? 'md:order-2' : ''}`}>
            {p.story && <p className="editorial text-3xl italic" style={{ color: c.theme.accent }}>“{p.story}”</p>}
            <PieceLink p={p} />
          </div>
          <div className="grid auto-cols-fr grid-flow-col items-end gap-3 md:col-span-8">{shots.map((im, j) => (
            <motion.div key={im.url} initial={{ opacity: 0, rotate: j % 2 ? 4 : -4, y: 60 }} whileInView={{ opacity: 1, rotate: 0, y: j % 2 ? -24 : 0 }} viewport={{ once: true }} transition={{ delay: j * 0.12, duration: 0.9 }}>
              <Link to={`/product/${p.slug}`} className="plate block shadow-xl shadow-black/10" aria-label={`${p.name}, ${im.view}`}><Img src={im.url} alt="" className="w-full" /></Link>
            </motion.div>
          ))}</div>
        </div>
      </section>
    );
  })}</div>;
}

/** Edgy: an off-grid exhibition where each artwork can be turned over. */
function Gallery({ c, items }: Props) {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const spans = ['md:col-span-5', 'md:col-span-3 md:mt-40', 'md:col-span-4 md:mt-16', 'md:col-span-4 md:-mt-10', 'md:col-span-5 md:mt-24', 'md:col-span-3'];
  return <div className="shell grid grid-cols-2 gap-x-4 gap-y-14 py-20 md:grid-cols-12 md:gap-x-6">{items.map((p, i) => {
    const shots = images(p);
    // The back usually carries the main artwork, so it is shown first.
    const shot = shots[(flipped[p.slug] ? 0 : 1) % shots.length];
    return (
      <Reveal key={p.slug} className={spans[i % spans.length]}>
        <figure>
          <Link to={`/product/${p.slug}`} className="plate block overflow-hidden" aria-label={p.name}><Img key={shot.url} src={shot.url} alt={`${p.name}, ${shot.view}`} className="w-full transition duration-700 hover:scale-110" /></Link>
          <figcaption className="mt-3 flex items-start justify-between gap-2">
            <div><p className="wide" style={{ color: c.theme.accent }}>Plate {String(i + 1).padStart(2, '0')}</p><Link to={`/product/${p.slug}`} className="editorial mt-1 block text-xl sm:text-2xl">{p.name}</Link></div>
            {shots.length > 1 && <button type="button" onClick={() => setFlipped((f) => ({ ...f, [p.slug]: !f[p.slug] }))} className="wide min-h-11 border border-current/30 px-3" aria-label={`Turn ${p.name} over`}>Turn</button>}
          </figcaption>
        </figure>
      </Reveal>
    );
  })}</div>;
}

/** Together: complete outfits side by side, switchable by colour pairing. */
function Duo({ items }: Props) {
  return <>
    <div className="grid md:grid-cols-2">{items.map((p, i) => {
      const hex = p.colours[0].hex;
      const cut = firstImage(p).replace(/\.webp$/, '-cut.webp');
      const isCut = firstImage(p).includes('/catalogue/together-');
      return (
        <section key={p.slug} className="group relative flex min-h-[88svh] flex-col justify-between overflow-hidden p-6 sm:p-10" style={{ background: hex, color: i % 2 ? '#14110d' : '#fff' }}>
          <h2 className="display text-5xl sm:text-7xl">{p.colours[0].name}</h2>
          <Link to={`/product/${p.slug}`} aria-label={p.name} className="my-4 block h-[56svh] transition duration-700 ease-out-expo group-hover:scale-[1.04]">
            <Img src={isCut ? cut : firstImage(p)} alt={`${p.name}, complete outfit`} sizes="50vw" className="size-full object-contain drop-shadow-2xl" /></Link>
          <div className="flex flex-wrap items-end justify-between gap-4"><PieceLink p={p} /><Link to={`/product/${p.slug}`} className="btn" style={{ '--fg': '#fff', '--bg': '#14110d' } as CSSProperties}>View the look</Link></div>
        </section>
      );
    })}</div>
  </>;
}

/** Awakening: each artwork floods its own room with colour. */
function Psychedelic({ items }: Props) {
  const fields = ['conic-gradient(from 20deg,#ffb100,#ff3d6e,#7a2cff,#16b4ff,#ffb100)', 'conic-gradient(from 200deg,#1b1f8a,#00b3b8,#ffbf00,#d4145a,#1b1f8a)', 'conic-gradient(from 90deg,#e65c00,#53366b,#3d6b73,#c93200,#e65c00)'];
  return <>{items.map((p, i) => <Room key={p.slug} p={p} field={fields[i % fields.length]} flip={Boolean(i % 2)} />)}</>;
}
function Room({ p, field, flip }: { p: Product; field: string; flip: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const rotate = useTransform(scrollYProgress, [0, 1], [-4, 4]), scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.85, 1.05, 0.9]);
  const shots = images(p);
  const [angle, setAngle] = useState(0);
  const src = shots[angle]?.url ?? '';
  const hasCut = /\/catalogue\/(sunrise|galaxy|eruption)-(front|side)\.webp$/.test(src) && !src.includes('eruption-side');
  return (
    <section ref={ref} className="grain relative grid min-h-svh items-center overflow-hidden py-20">
      <div aria-hidden className="aura" style={{ background: field, animationDirection: flip ? 'reverse' : 'normal' }} />
      <div aria-hidden className="absolute inset-0 bg-ink/35" />
      <motion.p aria-hidden className="display absolute inset-x-0 top-[28%] -translate-y-1/2 text-center text-[22vw] mix-blend-overlay lg:top-1/2">{p.name.split(' ')[0]}</motion.p>
      <div className={`shell relative grid items-center gap-6 lg:grid-cols-[1.5fr_1fr] ${flip ? 'lg:[&>*:first-child]:order-2' : ''}`}>
        <motion.div style={{ rotate, scale }} className="h-[54svh] md:h-[62svh] lg:h-[66svh]"><Img src={hasCut ? src.replace(/\.webp$/, '-cut.webp') : src} alt={`${p.name}, ${shots[angle]?.view}`} sizes="60vw" className="size-full object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,0.5)]" /></motion.div>
        <div className="grid justify-items-center gap-5 text-center lg:justify-items-start lg:text-left"><h2 className="display text-6xl sm:text-8xl">{p.name.split(' ')[0]}</h2><PieceLink p={p} />
          <div className="flex gap-2">{shots.map((s, j) => <button key={s.url} type="button" aria-pressed={j === angle} onClick={() => setAngle(j)} className={`wide min-h-11 border px-4 ${j === angle ? 'bg-bone text-ink' : ''}`}>{s.view}</button>)}</div>
          <Link to={`/product/${p.slug}`} className="btn btn-solid">View the hoodie</Link></div>
      </div>
    </section>
  );
}

/** Caps: studio inspection, view by view, with the embroidery magnified under the pointer. */
function Detail({ items }: Props) {
  const [active, setActive] = useState(0), [view, setView] = useState(0), [origin, setOrigin] = useState<string | null>(null);
  const p = items[active] ?? items[0];
  const shots = images(p);
  const shot = shots[view] ?? shots[0];
  return (
    <div className="shell py-16">
      <div className="plate relative h-[52svh] overflow-hidden md:h-[68svh]" onPointerMove={(e) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }} onPointerLeave={() => setOrigin(null)}>
        <Img key={shot.url} src={shot.url} alt={`${p.name}, ${shot.view}`} sizes="100vw" eager className="size-full object-contain p-6 transition-transform duration-300" style={{ transformOrigin: origin ?? '50% 50%', transform: origin ? 'scale(2.1)' : 'none' }} />
        <p className="wide absolute left-4 top-4 hidden md:block">Move to inspect</p>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4"><PieceLink p={p} />
        <div className="flex gap-2">{shots.map((s, j) => <button key={s.url} type="button" aria-pressed={j === view} onClick={() => setView(j)} className={`wide min-h-11 border px-5 ${j === view ? 'bg-bone text-ink' : 'border-current/30'}`}>{s.view}</button>)}</div></div>
      <ul className="rail mt-8">{items.map((x, i) => <li key={x.slug} className="w-44"><button type="button" aria-pressed={i === active} onClick={() => { setActive(i); setView(0); }} className={`block w-full border-2 ${i === active ? 'border-gold' : 'border-transparent'}`}><span className="plate block aspect-square"><Img src={firstImage(x)} alt={x.name} sizes="176px" className="size-full object-contain p-2" /></span></button></li>)}</ul>
    </div>
  );
}

/** Edgy Caps: a loud, swipeable line-up. */
function Carousel({ c, items }: Props) {
  const rail = useRef<HTMLDivElement>(null);
  const step = (d: number) => rail.current?.scrollBy({ left: d * rail.current.clientWidth * 0.7, behavior: 'smooth' });
  return (
    <div className="py-12">
      <div className="shell mb-4 flex justify-end gap-2"><button type="button" className="btn !px-4" onClick={() => step(-1)} aria-label="Previous"><ArrowLeft size={16} /></button><button type="button" className="btn !px-4" onClick={() => step(1)} aria-label="Next"><ArrowRight size={16} /></button></div>
      <div ref={rail} className="rail shell !snap-x">{items.map((p) => (
        <motion.div key={p.slug} className="w-[82vw] !snap-center sm:w-[34rem]" whileInView={{ scale: 1, opacity: 1 }} initial={{ scale: 0.9, opacity: 0.4 }} viewport={{ amount: 0.6 }}>
          <Link to={`/product/${p.slug}`} className="plate group block aspect-[5/4] rounded-[50%_50%_0_0/18%_18%_0_0] border-b-8" style={{ borderColor: c.theme.accent }} aria-label={p.name}><Img src={firstImage(p)} alt="" sizes="544px" className="size-full object-contain p-8 transition duration-700 group-hover:-rotate-6 group-hover:scale-110" /></Link>
          <PieceLink p={p} className="mt-4" />
        </motion.div>
      ))}</div>
      <div className="shell mt-16"><ProductGrid products={items} /></div>
    </div>
  );
}

/** Layout for pieces without imagery-specific treatments, and for new collections. */
const LAYOUTS = { minimal: Minimal, elevated: Elevated, typographic: Typographic, gallery: Gallery, duo: Duo, psychedelic: Psychedelic, detail: Detail, carousel: Carousel };

export default function Collection() {
  const { slug } = useParams();
  const { collections, products } = useCatalogue();
  const index = collections.findIndex((x) => x.slug === slug);
  const c = collections[index];
  if (!c) return <Empty title="Not found"><Link to="/collections" className="btn">All collections</Link></Empty>;
  const items = orderIn(c, products);
  const illustrated = items.filter((p) => images(p).length);
  const rest = items.filter((p) => !images(p).length);
  const Layout = LAYOUTS[c.layout] ?? Minimal;
  const next = collections[(index + 1) % collections.length];
  const style = { background: c.theme.bg, color: c.theme.fg, '--fg': c.theme.fg, '--bg': c.theme.bg } as CSSProperties;
  return (
    <div style={style}>
      <Meta title={c.name} description={c.intro} />
      <header className="relative flex flex-col justify-end overflow-hidden pb-12 pt-24 md:min-h-[78svh] md:pt-32">
        {c.video ? <video src={c.video} autoPlay muted loop playsInline className="absolute inset-0 size-full object-cover opacity-50" /> : (
          <Parallax amount={24} className="relative mb-6 h-[44svh] w-full px-4 md:absolute md:inset-y-24 md:right-0 md:mb-0 md:h-auto md:w-1/2 md:px-0"><div className={`mx-auto h-full ${c.hero.includes('-cut') ? '' : 'plate md:w-4/5'}`}><Img src={c.hero} alt="" eager sizes="50vw" className="size-full object-contain" /></div></Parallax>
        )}
        <div className="shell relative grid max-w-4xl gap-4 md:max-w-[62%] md:gap-5 lg:max-w-4xl">
          <p className="wide" style={{ color: c.theme.accent }}>Collection {String(c.number).padStart(2, '0')}</p>
          <SplitText as="h1" text={c.name} className="display text-[clamp(3rem,8.5vw,9rem)]" />
          <p className="editorial max-w-xl text-3xl">{c.tagline}</p>
          <p className="max-w-md text-sm opacity-75">{c.intro}</p>
        </div>
      </header>
      {illustrated.length ? <Layout c={c} items={illustrated} /> : <p className="shell py-24 text-center opacity-70">Pieces for this collection are on their way.</p>}
      {rest.length > 0 && <div className="shell pb-20">{rest.map((p) => <ProductCard key={p.slug} product={p} />)}</div>}
      {next && next.slug !== c.slug && (
        <Link to={`/collections/${next.slug}`} className="group block py-24 text-center" style={{ background: next.theme.bg, color: next.theme.fg }}>
          <span className="wide opacity-70">Next collection</span><span className="display mt-3 block px-4 text-5xl transition group-hover:tracking-wider sm:text-8xl">{next.name}</span>
        </Link>
      )}
    </div>
  );
}
