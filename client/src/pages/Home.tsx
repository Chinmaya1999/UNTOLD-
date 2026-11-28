import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Intro } from '../components/Intro.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { Img, Magnetic, Meta, Parallax, Reveal, SplitText } from '../components/ui.tsx';
import { firstImage } from '../lib/format.ts';
import { orderIn } from '../lib/search.ts';
import { useCatalogue } from '../lib/store.tsx';

function Hero() {
  const { content: { home }, products } = useCatalogue();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const titleX = useTransform(scrollYProgress, [0, 1], ['0%', '-14%']);
  const figureY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const px = useSpring(useMotionValue(0), { stiffness: 60, damping: 20 });
  const auraX = useTransform(px, (v) => v * 40), figureX = useTransform(px, (v) => v * -18);
  const [slide, setSlide] = useState(0);
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const images = home.heroImages;
  useEffect(() => {
    if (!playing || images.length < 2) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % images.length), 5000);
    return () => clearInterval(t);
  }, [playing, images.length]);
  const featured = products.find((p) => p.colours.some((c) => c.images.some((i) => images[slide]?.startsWith(i.url.replace('.webp', '')))));

  return (
    <section ref={ref} aria-label="Campaign" className="grain relative flex min-h-svh flex-col justify-end overflow-hidden bg-ink"
      onPointerMove={(e) => { if (e.pointerType === 'mouse') px.set(e.clientX / innerWidth - 0.5); }}>
      {home.heroVideo ? <video className="absolute inset-0 size-full object-cover opacity-55" src={home.heroVideo} autoPlay muted loop playsInline /> : (
        <>
          <motion.div aria-hidden style={{ x: auraX }} className="absolute inset-y-0 right-0 w-full overflow-hidden opacity-45 lg:w-3/4 lg:[mask-image:linear-gradient(to_right,transparent,black_40%)]"><div className="aura" /></motion.div>
          <motion.div style={{ y: figureY, x: figureX }} className="absolute inset-x-0 bottom-[36%] top-20 md:bottom-0 md:top-24 lg:left-[38%]">
            {images.map((src, i) => (
              <motion.div key={src} className="absolute inset-0" initial={false} animate={{ opacity: i === slide ? 1 : 0, scale: i === slide ? 1 : 1.07 }} transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}>
                <Img src={src} alt={i === slide ? 'UNTOLD campaign garment' : ''} eager={i === 0} sizes="(max-width: 1024px) 100vw, 62vw" className="size-full object-contain object-bottom" />
              </motion.div>
            ))}
          </motion.div>
        </>
      )}
      <div aria-hidden className="absolute inset-0 bg-linear-to-t from-ink via-ink/35 to-transparent" />
      <div className="shell relative pb-20 md:pb-24">
        <p className="wide mb-4 text-gold">{home.heroEyebrow}</p>
        <motion.div style={{ x: titleX }}><SplitText as="h1" text={home.heroTitle} className="display max-w-[9ch] text-[clamp(3.6rem,min(14vw,18svh),15rem)]" delay={0.2} /></motion.div>
        <Reveal delay={0.5} className="mt-6 flex max-w-xl flex-col gap-6">
          <p className="editorial text-xl opacity-90 sm:text-2xl">{home.heroText}</p>
          <div className="grid gap-3 min-[420px]:flex min-[420px]:flex-wrap [&>span]:grid">
            <Magnetic><Link to="/showroom" className="btn btn-solid">Explore the universe</Link></Magnetic>
            <Magnetic><Link to="/collections" className="btn">Discover the collection</Link></Magnetic>
          </div>
        </Reveal>
      </div>
      {!home.heroVideo && images.length > 1 && (
        <div className="shell absolute inset-x-0 bottom-5 flex items-center justify-between gap-4">
          <div className="flex items-center">
            {images.map((src, i) => <button key={src} type="button" onClick={() => { setSlide(i); setPlaying(false); }} aria-label={`Show campaign image ${i + 1}`} aria-pressed={i === slide} className="grid h-9 w-10 place-items-center"><span className={`h-px w-8 ${i === slide ? 'bg-gold' : 'bg-bone/35'}`} /></button>)}
            <button type="button" onClick={() => setPlaying((p) => !p)} className="wide ml-3 min-h-9 opacity-70">{playing ? 'Pause' : 'Play'}</button>
          </div>
          {featured && <Link to={`/product/${featured.slug}`} className="link hidden text-xs sm:block">Shown: {featured.name}</Link>}
        </div>
      )}
    </section>
  );
}

function Marquee({ words }: { words: string[] }) {
  const { scrollYProgress } = useScroll();
  const x = useTransform(scrollYProgress, [0, 1], ['0%', '-60%']);
  return (
    <div aria-hidden className="overflow-hidden border-y border-bone/15 py-4">
      <motion.p style={{ x }} className="display flex w-max gap-10 whitespace-nowrap text-6xl sm:text-8xl">{[...words, ...words].map((w, i) => <span key={i} className={i % 2 ? 'editorial font-normal italic normal-case text-gold' : ''}>{w}</span>)}</motion.p>
    </div>
  );
}

function CollectionStack() {
  const { collections, products } = useCatalogue();
  return (
    <section aria-label="Collections">
      {collections.map((c, i) => {
        const items = orderIn(c, products);
        return (
          <article key={c.slug} className="relative flex min-h-[88svh] flex-col justify-between overflow-hidden md:sticky md:top-0 md:min-h-svh" style={{ background: c.theme.bg, color: c.theme.fg }}>
            <div className={`shell grid flex-1 content-center items-center gap-6 pt-24 md:grid-cols-2 md:gap-8 md:pt-28 ${i % 2 ? 'md:[&>*:first-child]:order-2' : ''}`}>
              <Reveal className="relative z-10 order-2 flex flex-col items-start gap-4 sm:gap-5 md:order-none">
                <p className="wide" style={{ color: c.theme.accent }}>Collection {String(c.number).padStart(2, '0')} · {items.length} pieces</p>
                <h2 className="display text-[clamp(3rem,7vw,7.5rem)]">{c.name.replace('UNTOLD X Rapheal — ', '').replace('UNTOLD ', '')}</h2>
                <p className="editorial text-2xl sm:text-3xl">{c.tagline}</p>
                <p className="max-w-md text-sm opacity-75">{c.intro}</p>
                <Link to={`/collections/${c.slug}`} className="btn" style={{ '--fg': c.theme.fg, '--bg': c.theme.bg } as React.CSSProperties}>Explore {c.name.split('— ').pop()} <ArrowRight size={14} /></Link>
                <ul className="mt-2 flex gap-2">{items.slice(0, 4).map((p) => (
                  <li key={p.slug}><Link to={`/product/${p.slug}`} className="plate block size-16 sm:size-20" aria-label={p.name}><Img src={firstImage(p)} alt="" sizes="80px" className="size-full object-contain p-1" /></Link></li>
                ))}</ul>
              </Reveal>
              <Parallax amount={24} className="order-1 h-[40svh] md:order-none md:h-[60svh] lg:h-[74svh]">
                {c.hero.includes('-cut') ? <Img src={c.hero} alt={`${c.name} artwork`} sizes="50vw" className="size-full object-contain drop-shadow-2xl" />
                  : <div className="plate mx-auto size-full"><Img src={c.hero} alt={`${c.name} artwork`} sizes="50vw" className="size-full object-contain p-4" /></div>}
              </Parallax>
            </div>
            <div className="h-10" />
          </article>
        );
      })}
    </section>
  );
}

function Editorial() {
  const { content: { home } } = useCatalogue();
  const [a, b, c] = home.editorialImages;
  return (
    <section className="relative z-10 bg-bone py-28 text-ink">
      <div className="shell">
        <SplitText text={home.editorialTitle} className="display max-w-6xl text-[clamp(3rem,8.5vw,9rem)]" />
        <div className="mt-16 grid items-start gap-5 md:grid-cols-12">
          {a && <Parallax amount={30} className="md:col-span-5"><div className="plate"><Img src={a} alt="Garment artwork, detail one" sizes="40vw" className="w-full" /></div></Parallax>}
          <div className="flex flex-col gap-8 md:col-span-3 md:pt-40">
            <p className="editorial text-2xl">{home.editorialBody}</p>
            <Link to="/stories" className="btn self-start" style={{ '--fg': '#0a0a0b', '--bg': '#f1eee8' } as React.CSSProperties}>Read the stories</Link>
            {b && <Parallax amount={60}><div className="plate border border-ink/10"><Img src={b} alt="Garment artwork, detail two" sizes="25vw" className="w-full" /></div></Parallax>}
          </div>
          {c && <Parallax amount={90} className="md:col-span-4 md:pt-16"><div className="plate"><Img src={c} alt="Garment artwork, detail three" sizes="33vw" className="w-full" /></div></Parallax>}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { products, content: { home }, collections } = useCatalogue();
  const featured = products.filter((p) => p.featured).slice(0, 12);
  return (
    <>
      <Meta title="" description={home.heroText} />
      <Intro />
      <Hero />
      <Marquee words={['Not made to follow', 'Every story is untold', 'Made to be expressed']} />
      {collections.length > 0 && <CollectionStack />}
      <Editorial />
      <section className="relative z-10 bg-ink py-24">
        <div className="shell flex flex-wrap items-end justify-between gap-4"><SplitText text={home.featuredTitle} className="display max-w-3xl text-5xl sm:text-7xl" /><Link to="/shop" className="link text-sm">Shop everything</Link></div>
        <div className="shell rail mt-10 scroll-pl-4">{featured.map((p) => <div key={p.slug} className="w-[72vw] sm:w-80"><ProductCard product={p} /></div>)}</div>
      </section>
      <section className="grain relative z-10 flex min-h-svh items-end overflow-hidden bg-[#140c26]">
        <div className="aura opacity-60" aria-hidden />
        <Parallax amount={70} className="absolute inset-x-0 bottom-0 top-16 md:left-1/3"><Img src={home.campaignImage} alt="Campaign visual" sizes="70vw" className="size-full object-contain drop-shadow-2xl" /></Parallax>
        <div aria-hidden className="absolute inset-0 bg-linear-to-t from-ink/90 to-transparent md:bg-linear-to-r" />
        <Reveal className="shell relative flex max-w-3xl flex-col items-start gap-6 pb-20">
          <h2 className="display text-[clamp(3.5rem,10vw,10rem)]">{home.campaignTitle}</h2>
          <p className="editorial text-2xl">{home.campaignText}</p>
          <div className="flex flex-wrap gap-3"><Link to="/collections/awakening" className="btn btn-solid">Enter Awakening</Link><Link to="/runway" className="btn">Watch the runway</Link></div>
        </Reveal>
      </section>
    </>
  );
}
