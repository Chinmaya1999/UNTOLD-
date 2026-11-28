import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import type { Hotspot, ProductImage } from '../../../shared/types.ts';
import { kindLabel } from '../lib/format.ts';
import { Close, Img, Sheet } from './ui.tsx';

/** Drag-to-rotate viewer. Only offered when a real frame sequence has been uploaded. */
function Spin({ frames, name }: { frames: string[]; name: string }) {
  const [frame, setFrame] = useState(0);
  const start = useRef<{ x: number; f: number } | null>(null);
  useEffect(() => { frames.forEach((src) => { new Image().src = src; }); }, [frames]);
  const wrap = (n: number) => ((n % frames.length) + frames.length) % frames.length;
  return (
    <div className="relative size-full touch-pan-y select-none" onPointerDown={(e) => { start.current = { x: e.clientX, f: frame }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (start.current) setFrame(wrap(start.current.f + Math.round((e.clientX - start.current.x) / 12))); }} onPointerUp={() => { start.current = null; }} onPointerCancel={() => { start.current = null; }}>
      <img src={frames[frame]} alt={`${name}, rotated view`} draggable={false} className="size-full object-contain" />
      <input type="range" min={0} max={frames.length - 1} value={frame} onChange={(e) => setFrame(Number(e.target.value))} aria-label="Rotate product" className="absolute inset-x-1/4 bottom-4 accent-black" />
    </div>
  );
}

function Zoom({ image, name, onClose }: { image: ProductImage; name: string; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const pan = (e: RPE) => { if (e.pointerType === 'mouse' || e.buttons) { const r = e.currentTarget.getBoundingClientRect(); setPos({ x: Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)), y: Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)) }); } };
  return (
    <div className="plate flex h-full flex-col">
      <div className="flex items-center justify-end gap-1 p-2">
        <button type="button" className="grid size-11 place-items-center" onClick={() => setScale((s) => Math.max(1, s - 0.75))} aria-label="Zoom out"><Minus size={18} /></button>
        <output className="w-14 text-center text-sm">{Math.round(scale * 100)}%</output>
        <button type="button" className="grid size-11 place-items-center" onClick={() => setScale((s) => Math.min(4, s + 0.75))} aria-label="Zoom in"><Plus size={18} /></button>
        <Close onClick={onClose} />
      </div>
      <div className="min-h-0 flex-1 touch-none overflow-hidden" onPointerMove={pan} onClick={() => setScale((s) => (s >= 2.5 ? 1 : s + 0.75))}>
        <img src={image.url} alt={`${name}, ${image.view}, enlarged`} className="size-full object-contain transition-transform duration-300" style={{ transform: `scale(${scale})`, transformOrigin: `${pos.x}% ${pos.y}%` }} />
      </div>
    </div>
  );
}

export function Gallery({ name, images, hotspots, spinFrames, video, fallback, colourName }: { name: string; images: ProductImage[]; hotspots: Hotspot[]; spinFrames: string[]; video: string; fallback?: string; colourName: string }) {
  type View = { key: string; label: string } & ({ type: 'image'; image: ProductImage } | { type: 'spin' } | { type: 'video' });
  const views: View[] = [
    ...images.map((image) => ({ key: image.url, label: image.view, type: 'image' as const, image })),
    ...(spinFrames.length > 1 ? [{ key: 'spin', label: '360°', type: 'spin' as const }] : []),
    ...(video ? [{ key: 'video', label: 'Film', type: 'video' as const }] : []),
  ];
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [spot, setSpot] = useState<number | null>(null);
  const natural = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(0.8);
  const swipe = useRef<number | null>(null);
  const view = views[Math.min(index, views.length - 1)];
  useEffect(() => { setIndex(0); setSpot(null); }, [images[0]?.url]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (d: number) => { setSpot(null); setIndex((i) => (i + d + views.length) % views.length); };
  const spots = view?.type === 'image' ? hotspots.filter((h) => h.image === view.image.url) : [];

  return (
    <div className="flex flex-col gap-3 lg:flex-row-reverse">
      <div className="plate relative h-[56svh] min-h-80 overflow-hidden sm:h-[64svh] lg:h-[calc(100svh-9rem)] lg:flex-1" ref={natural}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}
        onTouchStart={(e) => { swipe.current = view?.type === 'spin' ? null : e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (swipe.current === null) return; const d = e.changedTouches[0].clientX - swipe.current; if (Math.abs(d) > 50 && views.length > 1) go(d < 0 ? 1 : -1); }}>
        {!view ? (
          <>
            {fallback && <Img src={fallback} alt="" className="size-full object-contain p-6 opacity-20 grayscale" />}
            <p className="absolute inset-0 grid place-content-center p-8 text-center"><span className="display block text-4xl">{colourName}</span><span className="mt-3 text-sm">This colourway has not been pictured yet.</span></p>
          </>
        ) : (
          <AnimatePresence mode="popLayout">
            <motion.div key={view.key} className="absolute inset-0 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center p-3 [container-type:size]" initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
              {view.type === 'spin' ? <Spin frames={spinFrames} name={name} /> : view.type === 'video' ? <video src={video} controls playsInline muted className="size-full object-contain" /> : (
                // The wrapper takes the image's aspect ratio so hotspot percentages land on the garment.
                <div className="relative" style={{ aspectRatio: ratio, width: `min(100cqw, ${ratio * 100}cqh)` }}>
                  <button type="button" onClick={() => setZoom(true)} className="size-full cursor-zoom-in" aria-label={`Enlarge ${view.image.view} view`}>
                    <img src={view.image.url} alt={`${name} in ${colourName}, ${view.image.view}`} className="size-full object-contain" fetchPriority="high" onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />
                  </button>
                  {spots.map((h, i) => (
                    <span key={i} className="absolute" style={{ left: `${h.x}%`, top: `${h.y}%` }}>
                      <button type="button" onClick={() => setSpot(spot === i ? null : i)} aria-expanded={spot === i} aria-label={`Detail: ${h.title}`} className="absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full">
                        <span className="grid size-6 place-items-center rounded-full bg-ink text-bone shadow-[0_0_0_4px_rgba(10,10,11,0.2)]"><Plus size={13} className={spot === i ? 'rotate-45' : ''} /></span></button>
                      {spot === i && <span role="status" className={`absolute top-5 z-10 w-52 bg-ink p-3 text-left text-xs text-bone ${h.x > 55 ? 'right-0' : 'left-0'}`}><strong className="wide mb-1 block">{h.title}</strong>{h.body}</span>}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
        {views.length > 1 && <>
          <button type="button" onClick={() => go(-1)} aria-label="Previous view" className="absolute left-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center"><ChevronLeft strokeWidth={1.2} /></button>
          <button type="button" onClick={() => go(1)} aria-label="Next view" className="absolute right-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center"><ChevronRight strokeWidth={1.2} /></button>
        </>}
        {view?.type === 'image' && <>
          <button type="button" onClick={() => setZoom(true)} aria-label="Open zoom" className="absolute right-2 top-2 grid size-11 place-items-center"><Expand size={18} strokeWidth={1.4} /></button>
          <p className="absolute bottom-2 left-3 right-3 text-[0.65rem] opacity-60">{kindLabel[view.image.kind]}</p>
        </>}
      </div>
      {views.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto lg:w-24 lg:flex-col">
          {views.map((v, i) => (
            <li key={v.key} className="shrink-0">
              <button type="button" onClick={() => { setIndex(i); setSpot(null); }} aria-pressed={i === index} className={`grid w-20 gap-1 border p-0.5 lg:w-full ${i === index ? 'border-current' : 'border-transparent opacity-60'}`}>
                <span className="plate relative grid aspect-square place-items-center overflow-hidden">{v.type === 'image' ? <Img src={v.image.url} alt="" sizes="96px" className="absolute inset-0 size-full object-contain" /> : <span className="display text-xl">{v.label}</span>}</span>
                <span className="text-[0.65rem]">{v.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Sheet open={zoom && view?.type === 'image'} onClose={() => setZoom(false)} label="Zoomed image" variant="full">{view?.type === 'image' && <Zoom image={view.image} name={name} onClose={() => setZoom(false)} />}</Sheet>
    </div>
  );
}
