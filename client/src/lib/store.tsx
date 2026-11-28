import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CartLine, Collection, Product, Quote, Settings, SiteContent, User } from '../../../shared/types.ts';
import { api } from './api.ts';
import { useStored } from './storage.ts';

export interface Catalogue { products: Product[]; collections: Collection[]; settings: Settings; content: SiteContent; paymentsEnabled: boolean }
type Panel = null | 'menu' | 'search' | 'bag';
interface Store {
  data: Catalogue | null; error: string | null; reload: () => void;
  user: User | null; authReady: boolean; setUser: (u: User | null) => void;
  cart: CartLine[]; count: number; add: (l: CartLine) => void; update: (i: number, l: Partial<CartLine>) => void; remove: (i: number) => void; clearCart: () => void; justAdded: string | null;
  wishlist: string[]; toggleWish: (slug: string) => void;
  panel: Panel; open: (p: Panel) => void;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;
/** For components that only render once the catalogue has loaded. */
export const useCatalogue = () => useContext(Ctx)!.data!;

const same = (a: CartLine, b: CartLine) => a.slug === b.slug && a.colour === b.colour && a.size === b.size;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Catalogue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cart, setCart] = useStored<CartLine[]>('untold.cart', []);
  const [wishlist, setWishlist] = useStored<string[]>('untold.wishlist', []);
  const [panel, open] = useState<Panel>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const reload = useCallback(() => {
    setError(null);
    api<Catalogue>('/catalogue').then(setData).catch((e: Error) => setError(e.message));
  }, []);
  // Member-only pieces depend on who is signed in, so reload when membership changes.
  useEffect(reload, [reload, user?.id, user?.member]);
  useEffect(() => { api<User | null>('/auth/me').then(setUser).catch(() => {}).finally(() => setAuthReady(true)); }, []);

  // On sign-in merge the guest wishlist with the account's; afterwards the account follows the device.
  const synced = useRef<string | null>(null);
  useEffect(() => {
    if (!user) {
      if (synced.current) { synced.current = null; setWishlist([]); } // do not leave an account's list behind on sign-out
      return;
    }
    if (synced.current === user.id) { api('/me/wishlist', 'PUT', { slugs: wishlist }).catch(() => {}); return; }
    api<{ wishlist: string[] }>('/me').then((me) => {
      synced.current = user.id;
      setWishlist((local) => [...new Set([...me.wishlist, ...local])]);
    }).catch(() => {});
  }, [user?.id, wishlist]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<Store>(() => ({
    data, error, reload, user, authReady, setUser, cart, wishlist, panel, open, justAdded,
    count: cart.reduce((n, l) => n + l.qty, 0),
    add: (line) => {
      setCart((c) => c.some((l) => same(l, line)) ? c.map((l) => same(l, line) ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l) : [...c, line].slice(-40));
      setJustAdded(line.slug); open('bag');
    },
    update: (i, patch) => setCart((c) => {
      const next = { ...c[i], ...patch };
      const dup = c.findIndex((l, j) => j !== i && same(l, next));
      if (dup < 0) return c.map((l, j) => (j === i ? next : l));
      return c.map((l, j) => (j === dup ? { ...l, qty: Math.min(20, l.qty + next.qty) } : l)).filter((_, j) => j !== i);
    }),
    remove: (i) => setCart((c) => c.filter((_, j) => j !== i)),
    clearCart: () => setCart([]),
    toggleWish: (slug) => setWishlist((w) => (w.includes(slug) ? w.filter((s) => s !== slug) : [...w, slug])),
  }), [data, error, reload, user, authReady, cart, wishlist, panel, justAdded, setCart, setWishlist]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Server-calculated totals for the current bag. */
export function useQuote(couponCode?: string | null, shippingId?: string | null) {
  const { cart, user } = useStore();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    api<Quote>('/cart/quote', 'POST', { lines: cart, couponCode, shippingId })
      .then((q) => { if (live) { setQuote(q); setError(null); } })
      .catch((e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [cart, couponCode, shippingId, user?.id, user?.member, tick]);
  return { quote, error, refresh: () => setTick((t) => t + 1) };
}
