import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { PERMISSIONS, type User } from '../../../shared/types.ts';
import { Field, Meta, Notice } from '../components/ui.tsx';
import { api } from '../lib/api.ts';
import { money } from '../lib/format.ts';
import { useCatalogue, useStore } from '../lib/store.tsx';

export interface OrderView {
  number: string; accessToken?: string; status: string; paymentStatus: string; total: number; currency: string; createdAt: string;
  subtotal?: number; discount?: number; shipping?: number; tax?: number; taxLabel?: string; pricesIncludeTax?: boolean;
  tracking?: { carrier?: string; number?: string; url?: string };
  lines: { sku: string; name: string; colourName: string; size: string; qty: number; lineTotal: number }[];
}
interface Look { _id: string; name: string; items: { slug: string; colour: string }[] }

function SignIn() {
  const { setUser } = useStore();
  const [join, setJoin] = useState(false), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setError('');
    try { setUser(await api<User>(join ? '/auth/register' : '/auth/login', 'POST', Object.fromEntries(new FormData(e.currentTarget)))); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <div className="shell mx-auto max-w-md pb-24 pt-40">
      <h1 className="display text-6xl">{join ? 'Create account' : 'Sign in'}</h1>
      <form key={String(join)} onSubmit={submit} className="mt-8 grid gap-4">
        {join && <Field label="Name" name="name" required minLength={2} autoComplete="name" />}
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label={join ? 'Password (at least 10 characters)' : 'Password'} name="password" type="password" required minLength={join ? 10 : 1} maxLength={72} autoComplete={join ? 'new-password' : 'current-password'} />
        {error && <Notice tone="error">{error}</Notice>}
        <button className="btn btn-solid" disabled={busy}>{join ? 'Create account' : 'Sign in'}</button>
      </form>
      <button type="button" className="link mt-5 min-h-11 text-sm" onClick={() => { setJoin(!join); setError(''); }}>{join ? 'I already have an account' : 'New here? Create an account'}</button>
    </div>
  );
}

function Dashboard({ user }: { user: User }) {
  const { setUser } = useStore();
  const { products } = useCatalogue();
  const [me, setMe] = useState<{ orders: OrderView[]; looks: Look[] } | null>(null);
  const [error, setError] = useState(''), [returning, setReturning] = useState<string | null>(null);
  const load = useCallback(() => { api<{ orders: OrderView[]; looks: Look[] }>('/me').then(setMe).catch((e: Error) => setError(e.message)); }, []);
  useEffect(load, [load]);
  const act = async (fn: () => Promise<unknown>) => { try { setError(''); await fn(); load(); } catch (e) { setError((e as Error).message); } };
  return (
    <div className="shell pb-24 pt-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="wide opacity-60">{user.email}{user.member && ' · Society member'}</p><h1 className="display mt-2 text-6xl sm:text-8xl">{user.name}</h1></div>
        <div className="flex flex-wrap gap-3">{PERMISSIONS[user.role].length > 0 && <Link to="/admin" className="btn">Admin console</Link>}<Link to="/wishlist" className="btn">Wishlist</Link>
          <button type="button" className="btn" onClick={() => act(async () => { await api('/auth/logout', 'POST'); setUser(null); })}>Sign out</button></div>
      </div>
      {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
      <h2 className="wide mb-3 mt-14">Orders</h2>
      {!me ? <p className="opacity-60">Loading…</p> : !me.orders.length ? <p className="opacity-70">No orders yet.</p> : (
        <ul className="divide-y divide-current/20 border-y border-current/20">{me.orders.map((o) => (
          <li key={o.number} className="flex flex-wrap items-center gap-4 py-4 text-sm">
            <div className="min-w-48 flex-1"><Link className="link font-medium" to={`/order/${o.number}?token=${o.accessToken}`}>{o.number}</Link><p className="opacity-60">{new Date(o.createdAt).toLocaleDateString()} · {o.lines.map((l) => l.name).join(', ')}</p></div>
            <span className="wide">{o.status.replace(/_/g, ' ')}</span><span>{money(o.total, o.currency)}</span>
            {o.status === 'delivered' && (returning === o.number
              ? <form className="flex w-full gap-2" onSubmit={(e) => { e.preventDefault(); const reason = new FormData(e.currentTarget).get('reason'); act(() => api(`/orders/${o.number}/return`, 'POST', { reason })); setReturning(null); }}><input name="reason" required minLength={5} className="input" aria-label="Reason for return" placeholder="Reason for return" /><button className="btn">Send</button></form>
              : <button type="button" className="link" onClick={() => setReturning(o.number)}>Request return</button>)}
          </li>))}</ul>
      )}
      <h2 className="wide mb-3 mt-14">Saved looks</h2>
      {me && !me.looks.length ? <p className="opacity-70">Build one in the <Link to="/studio" className="link">Studio</Link>.</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{me?.looks.map((l) => (
          <li key={l._id} className="border border-current/20 p-4"><p className="editorial text-2xl">{l.name}</p>
            <ul className="my-3 text-sm opacity-75">{l.items.map((i) => <li key={i.slug}>{products.find((p) => p.slug === i.slug)?.name ?? 'No longer available'}</li>)}</ul>
            <div className="flex gap-4 text-sm"><Link className="link" to={`/studio?look=${encodeURIComponent(l.items.map((i) => `${i.slug}:${i.colour}`).join(','))}`}>Open</Link><button type="button" className="link" onClick={() => act(() => api(`/me/looks/${l._id}`, 'DELETE'))}>Delete</button></div></li>))}</ul>
      )}
    </div>
  );
}

export default function Account() {
  const { user, authReady } = useStore();
  return <><Meta title="Account" />{!authReady ? <div className="min-h-svh" /> : user ? <Dashboard key={user.id} user={user} /> : <SignIn />}</>;
}
