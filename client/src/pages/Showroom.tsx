import { lazy, Suspense, useState, Component, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Img, Meta, Reveal } from '../components/ui.tsx';
import { firstImage } from '../lib/format.ts';
import { orderIn } from '../lib/search.ts';
import { useCatalogue } from '../lib/store.tsx';

const Gallery3D = lazy(() => import('../components/Gallery3D.tsx'));

class WebGLBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
const canRender3D = () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return false;
  try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; }
};

/** The conventional route through the same exhibits: no WebGL needed. */
function ListView() {
  const { collections, products } = useCatalogue();
  return (
    <div className="shell grid gap-16 pb-24 pt-10">{collections.map((c) => (
      <section key={c.slug} aria-labelledby={`room-${c.slug}`}><Reveal>
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id={`room-${c.slug}`} className="display text-4xl sm:text-6xl">{c.name}</h2><Link to={`/collections/${c.slug}`} className="link text-sm">Enter collection</Link></div>
        <ul className="rail mt-5">{orderIn(c, products).map((p) => <li key={p.slug} className="w-48 sm:w-64"><Link to={`/product/${p.slug}`} className="grid gap-2"><span className="plate block aspect-[4/5]"><Img src={firstImage(p)} alt="" sizes="256px" className="size-full object-contain" /></span><span className="text-sm">{p.name}</span></Link></li>)}</ul>
      </Reveal></section>))}</div>
  );
}

export default function Showroom() {
  const [supported] = useState(canRender3D);
  const [mode, setMode] = useState<'3d' | 'list'>(supported ? '3d' : 'list');
  return (
    <div className="pt-28">
      <Meta title="Showroom" description="An interactive fashion exhibition." />
      <div className="shell flex flex-wrap items-end justify-between gap-3 pb-4">
        <h1 className="display text-5xl sm:text-7xl">The showroom</h1>
        <div className="flex gap-2" role="group" aria-label="View">
          <button type="button" aria-pressed={mode === '3d'} disabled={!supported} onClick={() => setMode('3d')} className={`wide min-h-11 border px-4 disabled:opacity-40 ${mode === '3d' ? 'bg-bone text-ink' : 'border-current/30'}`}>Exhibition</button>
          <button type="button" aria-pressed={mode === 'list'} onClick={() => setMode('list')} className={`wide min-h-11 border px-4 ${mode === 'list' ? 'bg-bone text-ink' : 'border-current/30'}`}>Browse list</button>
        </div>
      </div>
      {mode === '3d' ? <WebGLBoundary onFail={() => setMode('list')}><Suspense fallback={<p className="grid h-[70svh] place-items-center" role="status">Opening the gallery…</p>}><Gallery3D onLost={() => setMode('list')} /></Suspense></WebGLBoundary> : <ListView />}
    </div>
  );
}
