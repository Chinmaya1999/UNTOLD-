import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Img, Meta } from '../components/ui.tsx';
import { orderIn } from '../lib/search.ts';
import { useCatalogue } from '../lib/store.tsx';

/** A timed walk through the collections. Uses collection films when the CMS has them. */
export default function Runway() {
  const { collections, products } = useCatalogue();
  const reduced = useReducedMotion();
  const looks = useMemo(() => collections.flatMap((c) => {
    const pieces = orderIn(c, products).flatMap((p) => { const url = p.colours.flatMap((x) => x.images)[0]?.url; return url ? [{ c, p, url }] : []; });
    return pieces.slice(0, 4);
  }), [collections, products]);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const go = (d: number) => setI((n) => (n + d + looks.length) % looks.length);
  useEffect(() => {
    if (!playing || !looks.length) return;
    const t = setTimeout(() => go(1), 4200);
    return () => clearTimeout(t);
  }, [i, playing, looks.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [looks.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = looks[i % looks.length];
  if (!look) return <p className="pt-40 text-center">The runway is being set.</p>;
  const { c, p, url } = look;
  const cut = /\/(galaxy|sunrise|eruption)-front\.webp$|\/together-[a-z-]+-front\.webp$|\/(double-hoodie|insignia-hoodie)-front\.webp$|\/soul-hoodie-back\.webp$/.test(url);
  return (
    <div className="grain relative flex h-svh min-h-[36rem] flex-col overflow-hidden transition-colors duration-1000" style={{ background: c.theme.bg, color: c.theme.fg }}>
      <Meta title="Runway" />
      <h1 className="sr-only">Virtual runway</h1>
      {c.video && <video key={c.video} src={c.video} autoPlay muted loop playsInline className="absolute inset-0 size-full object-cover opacity-35" />}
      <div aria-hidden className="absolute bottom-0 left-1/2 h-2/3 w-[140vw] -translate-x-1/2 bg-linear-to-t from-black/30 to-transparent [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]" />
      <AnimatePresence mode="popLayout">
        <motion.p key={c.slug} aria-hidden initial={{ opacity: 0, x: 120 }} animate={{ opacity: 0.12, x: 0 }} exit={{ opacity: 0, x: -120 }} transition={{ duration: 1.1 }} className="display absolute inset-x-0 top-1/3 whitespace-nowrap text-center text-[20vw]">{c.name.split('— ').pop()?.replace('UNTOLD ', '')}</motion.p>
      </AnimatePresence>
      <div className="relative min-h-0 flex-1 pt-28">
        <AnimatePresence mode="popLayout">
          <motion.div key={url} className="absolute inset-x-4 bottom-0 top-28 grid grid-rows-[minmax(0,1fr)] place-items-center" initial={{ opacity: 0, scale: 0.55, y: -60 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 1.35, y: 60 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
            {cut ? <Img src={url.replace('.webp', '-cut.webp')} alt={p.name} eager sizes="80vw" className="size-full object-contain drop-shadow-2xl" />
              : <div className="plate h-full max-w-full aspect-[4/5]"><Img src={url} alt={p.name} eager sizes="60vw" className="size-full object-contain p-3" /></div>}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="shell relative flex flex-wrap items-end justify-between gap-3 py-5">
        <div aria-live={playing ? 'off' : 'polite'}><p className="wide opacity-70">{c.name} · Look {i + 1} / {looks.length}</p><Link to={`/product/${p.slug}`} className="editorial link text-2xl sm:text-3xl">{p.name}</Link></div>
        <div className="flex gap-2">
          <button type="button" className="btn !px-4" onClick={() => { setPlaying(false); go(-1); }} aria-label="Previous look"><ChevronLeft size={16} /></button>
          <button type="button" className="btn !px-4" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
          <button type="button" className="btn !px-4" onClick={() => { setPlaying(false); go(1); }} aria-label="Next look"><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
  );
}
