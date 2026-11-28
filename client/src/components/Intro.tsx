import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { read, write } from '../lib/storage.ts';
import { Wordmark } from './ui.tsx';

const KEY = 'untold.intro';

/** First visit only: a short logo reveal that any click or key dismisses. */
export function Intro({ onDone }: { onDone?: () => void }) {
  const reduced = useReducedMotion();
  const [show, setShow] = useState(() => !read(KEY, false) && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const skip = useRef<HTMLButtonElement>(null);
  const finish = () => { write(KEY, true); setShow(false); onDone?.(); };
  useEffect(() => {
    if (!show) return;
    skip.current?.focus();
    const timer = setTimeout(finish, 3200);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); };
    addEventListener('keydown', key);
    return () => { clearTimeout(timer); removeEventListener('keydown', key); };
  }, [show]); // eslint-disable-line react-hooks/exhaustive-deps
  if (reduced) return null;
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="fixed inset-0 z-[90] grid place-items-center overflow-hidden bg-ink" exit={{ clipPath: 'inset(0 0 100% 0)' }} initial={{ clipPath: 'inset(0 0 0% 0)' }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }} onClick={finish}>
          <motion.div initial={{ clipPath: 'inset(0 100% 0 0)', scale: 1.12 }} animate={{ clipPath: 'inset(0 0% 0 0)', scale: 1 }} transition={{ duration: 1.7, ease: [0.76, 0, 0.24, 1] }}>
            <Wordmark className="w-[min(70vw,34rem)]" />
          </motion.div>
          <motion.p className="wide absolute top-[62%] text-center" initial={{ opacity: 0, letterSpacing: '0.8em' }} animate={{ opacity: 0.7, letterSpacing: '0.35em' }} transition={{ delay: 1.2, duration: 1.4 }}>Every piece has a story</motion.p>
          <button ref={skip} type="button" onClick={finish} className="btn absolute bottom-8 right-6">Skip intro</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
