import { AnimatePresence, motion } from 'framer-motion';
import { Heart, House, LayoutGrid, Menu, Search, ShoppingBag, User } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { api } from '../lib/api.ts';
import { useCatalogue, useStore } from '../lib/store.tsx';
import { BagDrawer } from './Bag.tsx';
import { SearchOverlay } from './Search.tsx';
import { Close, Img, Notice, Sheet, Wordmark } from './ui.tsx';

const NAV = [['Shop', '/shop'], ['Collections', '/collections'], ['New Arrivals', '/shop?new=1'], ['Stories', '/stories'], ['Showroom', '/showroom']] as const;
const MORE = [['Runway', '/runway'], ['Studio — build a look', '/studio'], ['UNTOLD Society', '/society']] as const;

function MegaMenu() {
  const { panel, open, user } = useStore();
  const { collections, content } = useCatalogue();
  const [hover, setHover] = useState<string | null>(null);
  const preview = collections.find((c) => c.slug === hover);
  const close = () => open(null);
  return (
    <Sheet open={panel === 'menu'} onClose={close} label="Menu" variant="full">
      <div className="shell flex min-h-full flex-col overflow-y-auto pb-10">
        <div className="flex items-center justify-between py-3"><Wordmark className="w-28" /><Close onClick={close} /></div>
        <div className="grid flex-1 content-start gap-10 pt-6 md:grid-cols-2 lg:grid-cols-[1fr_1.1fr_1fr] lg:content-stretch">
          <nav aria-label="Main">
            <ul>{[...NAV, ...MORE].map(([label, to], i) => (
              <motion.li key={to} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04, duration: 0.6 }}>
                <Link to={to} onClick={close} className={`display block py-1 hover:text-gold ${i < NAV.length ? 'text-5xl sm:text-6xl' : 'mt-2 text-2xl opacity-70'}`}>{label}</Link>
              </motion.li>
            ))}</ul>
            <div className="mt-8 flex gap-6 text-sm"><Link to="/account" onClick={close} className="link">{user ? 'Your account' : 'Sign in'}</Link><Link to="/wishlist" onClick={close} className="link">Wishlist</Link></div>
          </nav>
          <div>
            <h2 className="wide mb-4 opacity-55">The collections</h2>
            <ul className="divide-y divide-current/15 border-y border-current/15">{collections.map((c) => (
              <li key={c.slug}><Link to={`/collections/${c.slug}`} onClick={close} onPointerEnter={() => setHover(c.slug)} onFocus={() => setHover(c.slug)} className="flex min-h-14 items-baseline gap-4 py-3 hover:text-gold">
                <span className="wide opacity-50">{String(c.number).padStart(2, '0')}</span><span className="editorial text-2xl sm:text-3xl">{c.name}</span></Link></li>
            ))}</ul>
          </div>
          <figure className="relative hidden min-h-[28rem] overflow-hidden lg:block" style={{ background: preview?.theme.bg ?? '#f5f4f2' }}>
            <AnimatePresence mode="popLayout">
              <motion.div key={preview?.slug ?? 'default'} className="absolute inset-0" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
                <Img src={preview?.hero ?? content.navigation.menuImage} alt="" sizes="33vw" className="size-full object-contain" />
              </motion.div>
            </AnimatePresence>
            <figcaption className="editorial absolute inset-x-0 bottom-0 bg-ink/80 p-5 text-2xl">{preview?.tagline ?? content.navigation.menuCaption}</figcaption>
          </figure>
        </div>
      </div>
    </Sheet>
  );
}

function Header() {
  const { open, count } = useStore();
  const { content } = useCatalogue();
  const [solid, setSolid] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    const on = () => setSolid(scrollY > 24);
    on(); addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, [pathname]);
  const icon = 'grid size-11 place-items-center';
  return (
    <header className={`fixed inset-x-0 top-0 z-40 text-bone transition-colors duration-500 ${solid ? 'bg-ink/92 backdrop-blur-sm' : 'bg-linear-to-b from-ink from-30% via-ink/80 via-75% to-ink/0'}`}>
      {/* On smaller screens the announcement folds away once the visitor starts scrolling. */}
      {content.home.announcement && (
        <div className={`grid bg-bone text-ink transition-[grid-template-rows] duration-300 ${solid ? 'grid-rows-[0fr] lg:grid-rows-[1fr]' : 'grid-rows-[1fr]'}`}>
          <p className="wide min-h-0 overflow-hidden text-center !text-[0.55rem] !tracking-[0.06em] max-sm:![font-stretch:85%] sm:!text-[0.6rem] sm:!tracking-[0.22em]"><span className="block truncate px-3 py-1.5">{content.home.announcement}</span></p>
        </div>
      )}
      <div className="shell flex h-16 items-center justify-between gap-2">
        <div className="flex flex-1 items-center gap-1">
          <button type="button" onClick={() => open('menu')} className="-ml-3 flex min-h-11 items-center gap-2 px-3" aria-label="Open menu"><Menu size={20} strokeWidth={1.4} /><span className="wide hidden sm:inline xl:hidden">Menu</span></button>
          <nav aria-label="Primary" className="hidden items-center gap-6 xl:flex">{NAV.map(([label, to]) => <NavLink key={to} to={to} className="wide hover:text-gold">{label}</NavLink>)}</nav>
        </div>
        <Link to="/" className="shrink-0" aria-label="UNTOLD home"><Wordmark className="w-24 sm:w-32" /></Link>
        <div className="flex flex-1 items-center justify-end">
          <button type="button" className={icon} onClick={() => open('search')} aria-label="Search"><Search size={19} strokeWidth={1.4} /></button>
          <Link to="/account" className={`${icon} max-sm:hidden`} aria-label="Account"><User size={19} strokeWidth={1.4} /></Link>
          <Link to="/wishlist" className={`${icon} max-sm:hidden`} aria-label="Wishlist"><Heart size={19} strokeWidth={1.4} /></Link>
          <button type="button" className={`${icon} relative`} onClick={() => open('bag')} aria-label={`Shopping bag, ${count} items`}>
            <ShoppingBag size={19} strokeWidth={1.4} />
            {count > 0 && <motion.span key={count} initial={{ scale: 1.8 }} animate={{ scale: 1 }} className="absolute right-0.5 top-1 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[0.6rem] font-bold text-ink">{count}</motion.span>}
          </button>
        </div>
      </div>
    </header>
  );
}

export function Newsletter() {
  const { content } = useCatalogue();
  const [state, setState] = useState<{ ok?: boolean; error?: string }>({});
  return (
    <div className="max-w-xl">
      <h2 className="display text-5xl sm:text-7xl">{content.footer.newsletterTitle}</h2>
      <p className="mt-4 opacity-70">{content.footer.newsletterText}</p>
      {state.ok ? <div className="mt-6"><Notice>You are on the list.</Notice></div> : (
        <form className="mt-6 flex flex-wrap gap-3" onSubmit={async (e) => {
          e.preventDefault();
          const email = new FormData(e.currentTarget).get('email');
          try { await api('/newsletter', 'POST', { email }); setState({ ok: true }); } catch (err) { setState({ error: (err as Error).message }); }
        }}>
          <input name="email" type="email" required autoComplete="email" aria-label="Email address" placeholder="Email address" className="input min-w-52 flex-1" />
          <button className="btn btn-solid">Subscribe</button>
          {state.error && <Notice tone="error">{state.error}</Notice>}
        </form>
      )}
    </div>
  );
}

function Footer() {
  const { collections, content } = useCatalogue();
  const col = (title: string, links: readonly (readonly [string, string])[]) => (
    <div><h2 className="wide mb-4 opacity-55">{title}</h2><ul className="grid gap-2 text-sm">{links.map(([l, to]) => <li key={to}><Link to={to} className="hover:text-gold">{l}</Link></li>)}</ul></div>
  );
  const f = content.footer;
  return (
    <footer className="relative z-10 border-t border-bone/15 bg-ink text-bone">
      <div className="shell grid gap-12 py-20 lg:grid-cols-[1.3fr_1fr]">
        <Newsletter />
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {col('Collections', collections.map((c) => [c.name, `/collections/${c.slug}`] as const))}
          {col('Explore', [...NAV, ...MORE])}
          {col('Client care', [['Your account', '/account'], ['Wishlist', '/wishlist'], ['Delivery & returns', '/delivery']])}
        </div>
      </div>
      <div className="shell pb-10">
        <Wordmark className="w-full opacity-90" />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs opacity-65">
          <p>{f.statement}</p>
          <p className="flex gap-5">{f.contactEmail && <a className="link" href={`mailto:${f.contactEmail}`}>{f.contactEmail}</a>}{f.instagram && <a className="link" href={f.instagram} rel="noreferrer" target="_blank">Instagram</a>}</p>
          <p>© {new Date().getFullYear()} UNTOLD × Rapheal Lifestyle</p>
        </div>
      </div>
    </footer>
  );
}

/** Thumb-reach navigation for phones. Product pages show a buy bar instead. */
function TabBar() {
  const { open, count, wishlist, panel } = useStore();
  const item = 'relative flex min-h-16 flex-col items-center justify-center gap-1 text-[0.6rem] font-medium uppercase tracking-[0.14em]';
  const tone = (on: boolean) => `${item} ${on ? 'text-gold' : 'text-bone/75'}`;
  const badge = (n: number) => n > 0 && <span className="absolute left-1/2 top-2 ml-1.5 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[0.6rem] font-bold tracking-normal text-ink">{n}</span>;
  const icon = { size: 20, strokeWidth: 1.4 } as const;
  return (
    <nav aria-label="Quick" className="tabbar fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-bone/15 bg-ink/95 backdrop-blur-sm md:hidden">
      <NavLink to="/" end className={({ isActive }) => tone(isActive)}><House {...icon} />Home</NavLink>
      <NavLink to="/shop" className={({ isActive }) => tone(isActive)}><LayoutGrid {...icon} />Shop</NavLink>
      <button type="button" className={tone(panel === 'search')} onClick={() => open('search')}><Search {...icon} />Search</button>
      <NavLink to="/wishlist" className={({ isActive }) => tone(isActive)}><Heart {...icon} />Saved{badge(wishlist.length)}</NavLink>
      <button type="button" className={tone(panel === 'bag')} onClick={() => open('bag')}><ShoppingBag {...icon} />Bag{badge(count)}</button>
    </nav>
  );
}

/** A trailing ring that grows over interactive elements. The native cursor stays. */
function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled] = useState(() => matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches);
  useEffect(() => {
    if (!enabled) return;
    const move = (e: PointerEvent) => {
      const el = ref.current; if (!el) return;
      const big = Boolean((e.target as Element).closest?.('a, button'));
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      el.style.width = el.style.height = big ? '48px' : '28px';
      el.style.margin = big ? '-24px' : '-14px';
      el.style.opacity = (e.target as Element).closest?.('input, textarea, select') ? '0' : '1';
    };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, [enabled]);
  return enabled ? <div ref={ref} aria-hidden className="cursor-ring" style={{ opacity: 0 }} /> : null;
}

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { open } = useStore();
  useEffect(() => { open(null); scrollTo(0, 0); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const product = pathname.startsWith('/product/');
  // Checkout and the runway stay free of distractions.
  const tabs = !product && pathname !== '/checkout' && pathname !== '/runway';
  return (
    <div className={tabs ? 'has-tabbar' : product ? 'has-buybar' : ''}>
      <a href="#main" className="sr-only z-50 bg-bone p-3 text-ink focus:not-sr-only focus:fixed focus:left-2 focus:top-2">Skip to content</a>
      <Header />
      <motion.main id="main" key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="min-h-svh">{children}</motion.main>
      <Footer />
      {tabs && <TabBar />}
      <MegaMenu /><SearchOverlay /><BagDrawer /><Cursor />
    </div>
  );
}
