import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';

/** A small schema-driven editor so every admin screen shares one set of controls. */
export type Spec =
  | { key: string; label: string; type: 'text' | 'area' | 'bool' | 'color' | 'date'; hint?: string }
  | { key: string; label: string; type: 'number' | 'money'; nullable?: boolean; hint?: string }
  | { key: string; label: string; type: 'select'; options: readonly (string | [string, string])[]; hint?: string }
  | { key: string; label: string; type: 'tags'; hint?: string }
  | { key: string; label: string; type: 'media'; hint?: string }
  | { key: string; label: string; type: 'medialist'; hint?: string }
  | { key: string; label: string; type: 'group'; fields: Spec[]; hint?: string }
  | { key: string; label: string; type: 'list'; fields: Spec[]; blank: () => Record<string, unknown>; title?: (v: Record<string, unknown>) => string; hint?: string }
  | { key: string; label: string; type: 'table'; hint?: string };

type Obj = Record<string, unknown>;

function NumberInput({ value, onChange, scale, nullable, label }: { value: number | null; onChange: (v: number | null) => void; scale: number; nullable?: boolean; label: string }) {
  return <input className="input" type="number" inputMode="decimal" step={scale === 100 ? '0.01' : 'any'} aria-label={label} placeholder={nullable ? 'Not set' : ''}
    value={value === null || value === undefined ? '' : value / scale}
    onChange={(e) => { const raw = e.target.value; onChange(raw === '' ? (nullable ? null : 0) : scale === 100 ? Math.round(Number(raw) * 100) : Number(raw)); }} />;
}

const lines = (v: string) => v.split('\n');

export function Fields({ spec, value, onChange }: { spec: Spec[]; value: Obj; onChange: (v: Obj) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {spec.map((f) => {
        const v = value[f.key];
        const set = (next: unknown) => onChange({ ...value, [f.key]: next });
        const wide = ['area', 'group', 'list', 'medialist', 'table'].includes(f.type) ? 'md:col-span-2' : '';
        let control;
        if (f.type === 'text') control = <input className="input" value={(v as string) ?? ''} onChange={(e) => set(e.target.value)} />;
        else if (f.type === 'media') control = <input className="input" list="media-urls" value={(v as string) ?? ''} onChange={(e) => set(e.target.value)} placeholder="/uploads/… or https://…" />;
        else if (f.type === 'area') control = <textarea className="input min-h-28" value={(v as string) ?? ''} onChange={(e) => set(e.target.value)} />;
        else if (f.type === 'color') control = <input type="color" className="h-11 w-20" value={(v as string) || '#000000'} onChange={(e) => set(e.target.value)} />;
        else if (f.type === 'date') control = <input type="date" className="input" value={v ? String(v).slice(0, 10) : ''} onChange={(e) => set(e.target.value ? `${e.target.value}T23:59:59.000Z` : null)} />;
        else if (f.type === 'bool') control = <input type="checkbox" className="size-5 accent-[#c9a24a]" checked={Boolean(v)} onChange={(e) => set(e.target.checked)} />;
        else if (f.type === 'number' || f.type === 'money') control = <NumberInput label={f.label} value={v as number | null} onChange={set} scale={f.type === 'money' ? 100 : 1} nullable={f.nullable} />;
        else if (f.type === 'select') control = <select className="input" value={(v as string) ?? ''} onChange={(e) => set(e.target.value)}>{f.options.map((o) => { const [val, label] = Array.isArray(o) ? o : [o, o]; return <option key={val} value={val}>{label}</option>; })}</select>;
        else if (f.type === 'tags' || f.type === 'medialist') control = <textarea className="input min-h-20" value={((v as string[]) ?? []).join('\n')} onChange={(e) => set(lines(e.target.value))} placeholder="One per line" />;
        else if (f.type === 'table') {
          const rows = (v as string[][]) ?? [];
          control = <textarea className="input min-h-28 font-mono !text-sm" value={rows.map((r) => r.join(' | ')).join('\n')} onChange={(e) => set(lines(e.target.value).map((r) => r.split('|').map((c) => c.trim())))} placeholder="S | 60 | 70" />;
        } else if (f.type === 'group') control = <div className="border border-current/20 p-3"><Fields spec={f.fields} value={(v as Obj) ?? {}} onChange={set} /></div>;
        else if (f.type === 'list') {
          const list = f;
          const items = (v as Obj[]) ?? [];
          const move = (i: number, d: number) => { const n = [...items]; [n[i], n[i + d]] = [n[i + d], n[i]]; set(n); };
          control = (
            <div className="grid gap-2">
              {items.map((item, i) => (
                <details key={i} className="border border-current/20">
                  <summary className="flex min-h-11 items-center gap-2 px-3 text-sm"><span className="flex-1 truncate">{list.title?.(item) || `${f.label} ${i + 1}`}</span>
                    <button type="button" className="grid size-9 place-items-center disabled:opacity-30" disabled={i === 0} onClick={(e) => { e.preventDefault(); move(i, -1); }} aria-label="Move up"><ArrowUp size={14} /></button>
                    <button type="button" className="grid size-9 place-items-center disabled:opacity-30" disabled={i === items.length - 1} onClick={(e) => { e.preventDefault(); move(i, 1); }} aria-label="Move down"><ArrowDown size={14} /></button>
                    <button type="button" className="grid size-9 place-items-center" onClick={(e) => { e.preventDefault(); set(items.filter((_, j) => j !== i)); }} aria-label="Remove"><Trash2 size={14} /></button></summary>
                  <div className="p-3"><Fields spec={list.fields} value={item} onChange={(next) => set(items.map((x, j) => (j === i ? next : x)))} /></div>
                </details>
              ))}
              <button type="button" className="btn justify-self-start" onClick={() => set([...items, list.blank()])}><Plus size={14} />Add</button>
            </div>
          );
        }
        const Wrap = f.type === 'list' || f.type === 'group' ? 'div' : 'label';
        return <Wrap key={f.key} className={`field content-start ${wide}`}><span>{f.label}{f.hint && <em className="ml-2 not-italic opacity-60">{f.hint}</em>}</span>{control}</Wrap>;
      })}
    </div>
  );
}

/** Drops the blank lines that line-based editors leave behind before saving. */
export function tidy<T>(v: T): T {
  if (Array.isArray(v)) {
    const items = v.map(tidy);
    return (items.every((x) => typeof x === 'string') ? items.filter((x) => (x as string).trim() !== '').map((x) => (x as string).trim()) : items.filter((x) => !(Array.isArray(x) && x.length === 0))) as T;
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tidy(x)])) as T;
  return v;
}
