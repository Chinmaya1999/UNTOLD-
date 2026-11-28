import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router';
import { PERMISSIONS, ROLES, type Permission, type Settings } from '../../../shared/types.ts';
import { Field, Meta, Notice, Wordmark } from '../components/ui.tsx';
import { api } from '../lib/api.ts';
import { money } from '../lib/format.ts';
import { useStore } from '../lib/store.tsx';
import { Fields, tidy, type Spec } from './form.tsx';
import { collectionBlank, collectionSpec, contentSpecs, couponBlank, couponSpec, productBlank, productSpec, settingsSpec } from './specs.ts';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api<T>(path).then((d) => { setData(d); setError(''); }).catch((e: Error) => setError(e.message)), [path]);
  useEffect(() => { setData(null); load(); }, [load]);
  return { data, error, load, setData };
}
const Page = ({ title, actions, error, children }: { title: string; actions?: ReactNode; error?: string; children: ReactNode }) => (
  <div className="grid gap-5"><Meta title={`Admin · ${title}`} /><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="display text-4xl">{title}</h1>{actions}</div>{error && <Notice tone="error">{error}</Notice>}{children}</div>
);
const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <div className="overflow-x-auto"><table className="stack w-full text-left text-sm"><thead><tr>{head.map((h) => <th key={h} scope="col" className="wide border-b border-current/30 py-3 pr-4">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-label={head[j]} className="border-b border-current/10 py-3 pr-4 align-top">{c}</td>)}</tr>)}</tbody></table>{!rows.length && <p className="py-6 text-sm opacity-60">Nothing here yet.</p>}</div>
);

function Editor({ spec, value, onSave, onClose, onDelete, extra }: { spec: Spec[]; value: Row; onSave: (v: Row) => Promise<Row | void>; onClose?: () => void; onDelete?: () => Promise<void>; extra?: (v: Row, set: (v: Row) => void) => ReactNode }) {
  const [draft, setDraft] = useState(value);
  const [state, setState] = useState<{ busy?: boolean; ok?: boolean; error?: string }>({});
  const run = async (fn: () => Promise<void>) => { setState({ busy: true }); try { await fn(); setState({ ok: true }); } catch (e) { setState({ error: (e as Error).message }); } };
  const media = useMediaList();
  return (
    <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); // Adopt the saved record so its new version stamp is sent with the next edit.
      run(async () => { const saved = await onSave(tidy(draft)); if (saved) setDraft(saved); }); }}>
      <datalist id="media-urls">{media.map((u) => <option key={u} value={u} />)}</datalist>
      <Fields spec={spec} value={draft} onChange={(v) => { setDraft(v); setState({}); }} />
      {extra?.(draft, setDraft)}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-current/20 bg-ink py-4">
        <button className="btn btn-solid" disabled={state.busy}>Save</button>
        {onClose && <button type="button" className="btn" onClick={onClose}>Close</button>}
        {state.ok && <Notice>Saved.</Notice>}{state.error && <Notice tone="error">{state.error}</Notice>}
        {onDelete && <button type="button" className="link ml-auto min-h-11 text-sm text-red-400" onClick={() => { if (confirm('Delete this record permanently?')) run(onDelete); }}>Delete</button>}
      </div>
    </form>
  );
}
function useMediaList() {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => { api<{ url: string }[]>('/admin/media').then((m) => setUrls(m.map((x) => x.url))).catch(() => {}); }, []);
  return urls;
}

function Records({ title, path, spec, blank, columns, extra }: { title: string; path: string; spec: Spec[]; blank: () => Row; columns: [string, (r: Row) => ReactNode][]; extra?: (v: Row, set: (v: Row) => void) => ReactNode }) {
  const { data, error, load } = useLoad<Row[]>(`/admin/${path}`);
  const [editing, setEditing] = useState<Row | null>(null);
  const [query, setQuery] = useState('');
  const rows = useMemo(() => (data ?? []).filter((r) => JSON.stringify([r.name, r.slug, r.code]).toLowerCase().includes(query.toLowerCase())), [data, query]);
  if (editing) return (
    <Page title={editing._id ? `Edit ${title}` : `New ${title}`}>
      <Editor spec={spec} value={editing} extra={extra} onClose={() => setEditing(null)}
        onSave={async (v) => { const saved = await api<Row>(`/admin/${path}${editing._id ? `/${editing._id}` : ''}`, editing._id ? 'PUT' : 'POST', v); await load(); setEditing(saved); return saved; }}
        onDelete={editing._id ? async () => { await api(`/admin/${path}/${editing._id}`, 'DELETE'); await load(); setEditing(null); } : undefined} />
    </Page>
  );
  return (
    <Page title={`${title}s`} error={error} actions={<button type="button" className="btn btn-solid" onClick={() => setEditing(blank())}>New {title}</button>}>
      <input className="input max-w-sm" type="search" placeholder="Filter" aria-label="Filter" value={query} onChange={(e) => setQuery(e.target.value)} />
      {!data ? <p>Loading…</p> : <Table head={[...columns.map((c) => c[0]), '']} rows={rows.map((r) => [...columns.map((c) => c[1](r)), <button key="e" type="button" className="link" onClick={() => setEditing(r)}>Edit</button>])} />}
    </Page>
  );
}

const variantGenerator = (v: Row, set: (v: Row) => void) => (
  <button type="button" className="btn justify-self-start" onClick={() => {
    const have = new Set(v.variants.map((x: Row) => `${x.colour}|${x.size}`));
    const added = v.colours.flatMap((c: Row) => v.sizes.filter((s: string) => s.trim() && !have.has(`${c.key}|${s.trim()}`)).map((s: string) => ({ sku: `${v.slug}-${c.key}-${s.trim()}`.toUpperCase().replace(/\s+/g, '-'), colour: c.key, size: s.trim(), stock: 0 })));
    set({ ...v, variants: [...v.variants, ...added] });
  }}>Generate missing variants from colours × sizes</button>
);

function Dashboard() {
  const { data: d, error } = useLoad<Row>('/admin/dashboard');
  if (!d) return <Page title="Dashboard" error={error}><p>Loading…</p></Page>;
  const peak = Math.max(1, ...d.daily.map((x: Row) => x.revenue));
  const days = Array.from({ length: 30 }, (_, i) => { const date = new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10); return { date, revenue: d.daily.find((x: Row) => x._id === date)?.revenue ?? 0 }; });
  const s = d.setup;
  const todo = [
    s.unpriced && `${s.unpriced} of ${s.products} products have no price`, s.withoutStock && `${s.withoutStock} products have no sizes or stock`,
    !s.tax && 'Set the tax rate in Settings', !s.shipping && 'Add a delivery option in Settings', !s.policies && 'Publish delivery and returns policies', !s.payments && 'Add the Stripe keys on the server to accept payments',
  ].filter(Boolean) as string[];
  return (
    <Page title="Dashboard">
      {todo.length > 0 && <div className="border border-gold/60 p-4"><h2 className="wide mb-2 text-gold">Before you can sell</h2><ul className="list-inside list-disc text-sm">{todo.map((t) => <li key={t}>{t}</li>)}</ul></div>}
      <dl className="grid grid-cols-2 gap-px bg-bone/20 lg:grid-cols-4">{[['Revenue', money(d.revenue, d.currency)], ['Paid orders', d.paidOrders], ['Average order', money(d.aov, d.currency)], ['Customers', d.customers]].map(([k, v]) => <div key={k} className="bg-ink p-4"><dt className="wide opacity-60">{k}</dt><dd className="display mt-2 text-3xl">{v}</dd></div>)}</dl>
      <figure><figcaption className="wide mb-3 opacity-60">Revenue, last 30 days (UTC)</figcaption>
        <div className="flex h-40 items-end gap-0.5 border-b border-current/30" role="img" aria-label={`Daily revenue. Highest day ${money(d.daily.length ? peak : 0, d.currency)}.`}>{days.map((x) => <div key={x.date} title={`${x.date}: ${money(x.revenue, d.currency)}`} className="flex-1 bg-gold" style={{ height: `${(x.revenue / peak) * 100}%` }} />)}</div></figure>
      <div className="grid gap-8 lg:grid-cols-2">
        <div><h2 className="wide mb-2">Best sellers</h2><Table head={['Product', 'Units', 'Sales']} rows={d.best.map((x: Row) => [x.name, x.units, money(x.sales, d.currency)])} /></div>
        <div><h2 className="wide mb-2">Collections</h2><Table head={['Collection', 'Units', 'Line sales']} rows={d.collections.map((x: Row) => [x._id, x.units, money(x.sales, d.currency)])} /><p className="mt-2 text-xs opacity-55">Pieces in two collections count in both. Figures are before order discounts.</p></div>
      </div>
      <div><h2 className="wide mb-2">Inventory alerts</h2><Table head={['Product', 'SKU', 'Variant', 'Stock']} rows={d.lowStock.map((x: Row) => [x.name, x.sku, `${x.colour} / ${x.size}`, x.stock])} /></div>
    </Page>
  );
}

const NEXT: Record<string, string[]> = { pending_payment: ['cancelled'], paid: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: ['return_requested'], return_requested: ['returned', 'delivered'], needs_review: ['processing', 'cancelled'] };

function OrderDetail({ o, onChange }: { o: Row; onChange: () => Promise<unknown> }) {
  const [error, setError] = useState('');
  const send = async (path: string, method: string, body?: unknown) => { try { setError(''); await api(`/admin/orders/${o.number}${path}`, method, body); await onChange(); } catch (e) { setError((e as Error).message); } };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    send('', 'PATCH', { status: f.get('status') || undefined, note: f.get('note') || undefined, restock: f.get('restock') === 'on', tracking: { carrier: f.get('carrier'), number: f.get('tracking'), url: f.get('url') } });
  };
  const addr = (a: Row) => a && [a.name, a.line1, a.line2, a.city, a.region, a.postcode, a.country, a.phone].filter(Boolean).join(', ');
  return (
    <div className="grid gap-6">
      <p className="text-sm">{o.email} · <strong>{o.status}</strong> · payment <strong>{o.paymentStatus}</strong> · {money(o.total, o.currency)}</p>
      <div className="grid gap-4 text-sm md:grid-cols-2"><div><h3 className="wide mb-1">Ship to</h3>{addr(o.shippingAddress)}</div><div><h3 className="wide mb-1">Bill to</h3>{addr(o.billingAddress)}</div></div>
      <Table head={['Item', 'SKU', 'Variant', 'Qty', 'Total']} rows={o.lines.map((l: Row) => [l.name, l.sku, `${l.colourName} / ${l.size}`, l.qty, money(l.lineTotal, o.currency)])} />
      <form key={o.updatedAt} onSubmit={submit} className="grid gap-4 border border-current/20 p-4 md:grid-cols-3">
        <label className="field"><span>Change status</span><select name="status" className="input"><option value="">No change</option>{(NEXT[o.status] ?? []).map((s) => <option key={s}>{s}</option>)}</select></label>
        <Field label="Carrier" name="carrier" defaultValue={o.tracking?.carrier} /><Field label="Tracking number" name="tracking" defaultValue={o.tracking?.number} />
        <Field label="Tracking URL (https)" name="url" defaultValue={o.tracking?.url} /><div className="md:col-span-2"><Field label="Note" name="note" /></div>
        <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" name="restock" />Return items to stock (when cancelling or receiving a return)</label>
        <button className="btn btn-solid">Update order</button>
      </form>
      {o.paymentStatus === 'paid' && <button type="button" className="btn justify-self-start" onClick={() => { if (confirm(`Refund ${money(o.total, o.currency)} to the customer? This cannot be undone.`)) send('/refund', 'POST'); }}>Issue full refund</button>}
      {error && <Notice tone="error">{error}</Notice>}
      <div><h3 className="wide mb-2">History</h3><ul className="text-sm opacity-80">{o.history?.map((h: Row, i: number) => <li key={i}>{new Date(h.at).toLocaleString()} — {h.status} — {h.note} ({h.by})</li>)}</ul></div>
    </div>
  );
}

function Orders() {
  const [status, setStatus] = useState('');
  const { data, error, load } = useLoad<Row[]>(`/admin/orders${status ? `?status=${status}` : ''}`);
  const [open, setOpen] = useState<string | null>(null);
  const current = data?.find((o) => o.number === open);
  if (current) return <Page title={current.number} actions={<button type="button" className="btn" onClick={() => setOpen(null)}>All orders</button>}><OrderDetail o={current} onChange={load} /></Page>;
  return (
    <Page title="Orders" error={error} actions={<select className="input !w-auto" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{[...Object.keys(NEXT), 'returned', 'cancelled', 'refunded'].map((s) => <option key={s}>{s}</option>)}</select>}>
      {!data ? <p>Loading…</p> : <Table head={['Order', 'Date', 'Customer', 'Status', 'Payment', 'Total']} rows={data.map((o) => [<button key="o" type="button" className="link" onClick={() => setOpen(o.number)}>{o.number}</button>, new Date(o.createdAt).toLocaleDateString(), o.email, o.status, o.paymentStatus, money(o.total, o.currency)])} />}
    </Page>
  );
}

function Customers() {
  const { data, error } = useLoad<Row[]>('/admin/customers');
  const [open, setOpen] = useState<Row | null>(null);
  const [orders, setOrders] = useState<Row[]>([]);
  const settings = useLoad<{ currency: string }>('/admin/dashboard').data;
  const currency = settings?.currency ?? 'AED';
  const show = (c: Row) => { setOpen(c); setOrders([]); api<Row[]>(`/admin/customers/${c._id}/orders`).then(setOrders).catch(() => {}); };
  if (open) return (
    <Page title={open.name} actions={<button type="button" className="btn" onClick={() => setOpen(null)}>All customers</button>}>
      <p className="text-sm">{open.email} · {open.member ? 'Society member' : 'Not a member'} · joined {new Date(open.createdAt).toLocaleDateString()}</p>
      <p className="text-sm"><span className="wide mr-2">Wishlist</span>{open.wishlist.join(', ') || 'Empty'}</p>
      <Table head={['Order', 'Status', 'Total']} rows={orders.map((o) => [o.number, o.status, money(o.total, o.currency)])} />
    </Page>
  );
  return <Page title="Customers" error={error}>{!data ? <p>Loading…</p> : <Table head={['Name', 'Email', 'Member', 'Paid orders', 'Spent']} rows={data.map((c) => [<button key="n" type="button" className="link" onClick={() => show(c)}>{c.name}</button>, c.email, c.member ? 'Yes' : 'No', c.orders, money(c.spent, currency)])} />}</Page>;
}

function Content() {
  const { data, error, load } = useLoad<Row>('/admin/content');
  const subscribers = useLoad<Row[]>('/admin/subscribers').data;
  const [key, setKey] = useState('home');
  return (
    <Page title="Content" error={error}>
      <div className="flex flex-wrap gap-2">{Object.entries(contentSpecs).map(([k, v]) => <button key={k} type="button" aria-pressed={k === key} onClick={() => setKey(k)} className={`wide min-h-11 border px-4 ${k === key ? 'bg-bone text-ink' : 'border-current/30'}`}>{v.label}</button>)}</div>
      {data && <Editor key={key} spec={contentSpecs[key].spec} value={data[key]} onSave={async (v) => { await api(`/admin/content/${key}`, 'PUT', v); await load(); }} />}
      <details><summary className="wide min-h-11">Newsletter subscribers ({subscribers?.length ?? 0})</summary><ul className="text-sm">{subscribers?.map((s) => <li key={s._id}>{s.email}</li>)}</ul></details>
    </Page>
  );
}

function MediaLibrary() {
  const { data, error, load } = useLoad<Row[]>('/admin/media');
  const [state, setState] = useState('');
  const upload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget; setState('Uploading…');
    // Text fields must precede the file so the server has them when it reads the upload.
    const source = new FormData(form), body = new FormData();
    for (const k of ['kind', 'alt', 'file']) body.append(k, source.get(k)!);
    try { await api('/admin/media', 'POST', body); form.reset(); setState('Uploaded.'); await load(); } catch (err) { setState((err as Error).message); }
  };
  return (
    <Page title="Media" error={error}>
      <form onSubmit={upload} className="grid gap-4 border border-current/20 p-4 md:grid-cols-4">
        <label className="field"><span>File (image or video)</span><input className="input" type="file" name="file" required accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" /></label>
        <label className="field"><span>Type</span><select className="input" name="kind"><option value="photo">Product photograph</option><option value="mockup">Design mockup</option><option value="campaign">Campaign / generated</option></select></label>
        <Field label="Description" name="alt" /><button className="btn btn-solid self-end">Upload</button>
        {state && <p role="status" className="text-sm md:col-span-4">{state}</p>}
      </form>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">{data?.map((m) => (
        <li key={m._id} className="grid content-start gap-1 text-xs">{m.type === 'video' ? <video src={m.url} controls className="aspect-square w-full" /> : <img src={m.url.replace(/\.webp$/, '@sm.webp')} alt={m.alt} className="plate aspect-square w-full object-contain" loading="lazy" />}
          <span>{m.kind}</span><input readOnly className="input !min-h-8 !text-xs" value={m.url} onFocus={(e) => e.target.select()} aria-label="Media URL" /></li>))}</ul>
    </Page>
  );
}

function SettingsPage() {
  const { data, error, load } = useLoad<Settings>('/admin/settings');
  return <Page title="Settings" error={error}>{data && <Editor spec={settingsSpec} value={data as unknown as Row} onSave={async (v) => { await api('/admin/settings', 'PUT', v); await load(); }} />}</Page>;
}

function Staff() {
  const { data, error, load } = useLoad<Row[]>('/admin/staff');
  const [message, setMessage] = useState('');
  return (
    <Page title="Staff" error={error}>
      <form className="grid gap-4 md:grid-cols-3" onSubmit={async (e) => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget)); try { await api('/admin/staff', 'PUT', body); setMessage('Role updated.'); await load(); } catch (err) { setMessage((err as Error).message); } }}>
        <Field label="Email of an existing account" name="email" type="email" required />
        <label className="field"><span>Role</span><select className="input" name="role">{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label><button className="btn btn-solid self-end">Set role</button>
      </form>
      {message && <Notice>{message}</Notice>}
      <Table head={['Name', 'Email', 'Role']} rows={(data ?? []).map((u) => [u.name, u.email, u.role])} />
    </Page>
  );
}

export default function Admin() {
  const { user, authReady } = useStore();
  if (!authReady) return <div className="min-h-svh" />;
  const can = user ? PERMISSIONS[user.role] : [];
  if (!can.length) return (
    <div className="grid min-h-svh place-content-center justify-items-center gap-5 p-6 text-center"><Wordmark className="w-40" /><p>{user ? 'This account has no admin access.' : 'Sign in with a staff account to continue.'}</p><Link to="/account" className="btn">{user ? 'Your account' : 'Sign in'}</Link></div>
  );
  const sections: [string, string, Permission, ReactNode][] = [
    ['', 'Dashboard', 'dashboard', <Dashboard />],
    ['products', 'Products', 'products', <Records key="p" title="product" path="products" spec={productSpec} blank={productBlank} extra={variantGenerator} columns={[['Name', (r) => r.name], ['Status', (r) => r.status], ['Price', (r) => (r.price === null ? '—' : (r.price / 100).toFixed(2))], ['Stock', (r) => r.variants.reduce((s: number, v: Row) => s + v.stock, 0)]]} />],
    ['collections', 'Collections', 'collections', <Records key="c" title="collection" path="collections" spec={collectionSpec} blank={collectionBlank} columns={[['No.', (r) => r.number], ['Name', (r) => r.name], ['Layout', (r) => r.layout], ['Status', (r) => r.status]]} />],
    ['orders', 'Orders', 'orders', <Orders />],
    ['customers', 'Customers', 'customers', <Customers />],
    ['discounts', 'Discounts', 'coupons', <Records key="d" title="discount" path="coupons" spec={couponSpec} blank={couponBlank} columns={[['Code', (r) => r.code], ['Value', (r) => (r.type === 'percent' ? `${r.value}%` : (r.value / 100).toFixed(2))], ['Used', (r) => r.used], ['Active', (r) => (r.active ? 'Yes' : 'No')]]} />],
    ['content', 'Content', 'content', <Content />],
    ['media', 'Media', 'media', <MediaLibrary />],
    ['settings', 'Settings', 'settings', <SettingsPage />],
    ['staff', 'Staff', 'roles', <Staff />],
  ];
  const allowed = sections.filter((s) => can.includes(s[2]));
  return (
    <div className="min-h-svh md:grid md:grid-cols-[13rem_1fr]">
      <aside className="min-w-0 border-b border-current/20 p-4 max-md:sticky max-md:top-0 max-md:z-30 max-md:bg-ink md:sticky md:top-0 md:h-svh md:border-b-0 md:border-r">
        <Link to="/" aria-label="Back to store"><Wordmark className="w-28" /></Link><p className="wide mt-2 opacity-60">{user!.role.replace('_', ' ')}</p>
        <nav aria-label="Admin" className="mt-4 flex gap-1 overflow-x-auto md:grid">{allowed.map(([path, label]) => <NavLink key={path} to={`/admin/${path}`} end className={({ isActive }) => `min-h-11 content-center whitespace-nowrap px-3 text-sm ${isActive ? 'bg-bone text-ink' : 'hover:bg-bone/10'}`}>{label}</NavLink>)}</nav>
      </aside>
      <main className="min-w-0 p-4 md:p-8">
        <Routes>
          {allowed.map(([path, , , element]) => <Route key={path} path={`/admin/${path}`} element={element} />)}
          <Route path="*" element={<p>Choose a section.</p>} />
        </Routes>
      </main>
    </div>
  );
}
