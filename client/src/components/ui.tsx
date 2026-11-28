import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type InputHTMLAttributes, type ReactNode } from 'react';
import { small } from '../lib/format.ts';

const ease = [0.16, 1, 0.3, 1] as const;

export function Meta({ title, description }: { title: string; description?: string }) {
  useEffect(() => {
    document.title = title ? `${title} — UNTOLD` : 'UNTOLD — Not made to follow';
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description.slice(0, 160));
  }, [title, description]);
  return null;
}

export function Img({ src, alt, className = '', eager, sizes = '(max-width: 640px) 50vw, 33vw', style }: { src: string; alt: string; className?: string; eager?: boolean; sizes?: string; style?: CSSProperties }) {
  const sm = small(src);
  return <img src={src} srcSet={sm !== src ? `${sm} 520w, ${src} 1100w` : undefined} sizes={sm !== src ? sizes : undefined} alt={alt} className={className} style={style}
    loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : undefined} draggable={false} />;
}

export function Reveal({ children, delay = 0, className, y = 36 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: 0.9, delay, ease }}>{children}</motion.div>;
}

/** Word-by-word headline reveal. Screen readers get the sentence once. */
export function SplitText({ text, as: Tag = 'h2', className = '', delay = 0 }: { text: string; as?: 'h1' | 'h2' | 'h3' | 'p'; className?: string; delay?: number }) {
  return (
    <Tag className={className} aria-label={text}>
      <motion.span aria-hidden className="block" initial="hide" whileInView="show" viewport={{ once: true }} transition={{ staggerChildren: 0.07, delayChildren: delay }}>
        {text.split(' ').map((word, i) => (
          <span key={i}><span className="inline-block overflow-hidden pb-[0.06em] align-bottom">
            <motion.span className="inline-block" variants={{ hide: { y: '105%' }, show: { y: 0, transition: { duration: 0.9, ease } } }}>{word}</motion.span>
          </span>{' '}</span>
        ))}
      </motion.span>
    </Tag>
  );
}

export function Parallax({ children, amount = 60, className }: { children: ReactNode; amount?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [amount, -amount]);
  return <div ref={ref} className={className}><motion.div style={{ y }} className="h-full">{children}</motion.div></div>;
}

export function Magnetic({ children }: { children: ReactNode }) {
  const x = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 }), y = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 });
  return (
    <motion.span className="inline-block" style={{ x, y }}
      onPointerMove={(e) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left - r.width / 2) * 0.18); y.set((e.clientY - r.top - r.height / 2) * 0.25); }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>{children}</motion.span>
  );
}

/** Modal built on <dialog>: focus trapping, Escape and inert background come from the platform. */
export function Sheet({ open, onClose, label, variant = 'modal', children }: { open: boolean; onClose: () => void; label: string; variant?: 'drawer' | 'full' | 'modal'; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = ''; };
  }, [open]);
  return (
    <dialog ref={ref} aria-label={label} className={`sheet ${variant}`} onClose={() => { if (open) onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      {open && children}
    </dialog>
  );
}
export const Close = ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick} aria-label="Close" className="grid size-11 place-items-center"><X size={20} strokeWidth={1.4} /></button>;

export const Wordmark = ({ className = '' }: { className?: string }) =>
  <span role="img" aria-label="UNTOLD" className={`block bg-current ${className}`} style={{ aspectRatio: '5.9', mask: 'url(/media/wordmark.png) center / contain no-repeat', WebkitMask: 'url(/media/wordmark.png) center / contain no-repeat' }} />;

export const Notice = ({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'error' }) =>
  <p role={tone === 'error' ? 'alert' : 'status'} className={`border-l-2 py-1 pl-3 text-sm ${tone === 'error' ? 'border-red-500' : 'border-gold'}`}>{children}</p>;

export function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return <label className="field"><span>{label}</span><input className="input" {...props} /></label>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="shell grid min-h-[70svh] place-content-center justify-items-center gap-6 py-32 text-center"><h1 className="display text-5xl sm:text-7xl">{title}</h1>{children}</div>;
}
