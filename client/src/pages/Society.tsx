import { useState } from 'react';
import { Link } from 'react-router';
import type { User } from '../../../shared/types.ts';
import { ProductGrid } from '../components/ProductCard.tsx';
import { Meta, Notice, Reveal, SplitText } from '../components/ui.tsx';
import { api } from '../lib/api.ts';
import { useCatalogue, useStore } from '../lib/store.tsx';

export default function Society() {
  const { content: { society }, products } = useCatalogue();
  const { user, setUser } = useStore();
  const [error, setError] = useState('');
  const exclusive = products.filter((p) => p.memberOnly);
  const set = async (join: boolean) => { try { setError(''); setUser(await api<User>('/me/membership', 'POST', { join })); } catch (e) { setError((e as Error).message); } };
  return (
    <div className="shell pb-24 pt-40">
      <Meta title={society.title} description={society.intro} />
      <p className="wide text-gold">Membership</p>
      <SplitText as="h1" text={society.title} className="display mt-3 text-7xl sm:text-[11rem]" />
      <p className="editorial mt-6 max-w-2xl text-3xl">{society.intro}</p>
      <ol className="mt-14 grid gap-px bg-bone/20 sm:grid-cols-3">{society.benefits.map((b, i) => <li key={b} className="bg-ink py-8 pr-8 sm:px-8"><Reveal delay={i * 0.1}><span className="display text-6xl text-gold">{i + 1}</span><p className="mt-4">{b}</p></Reveal></li>)}</ol>
      <div className="mt-12 flex flex-wrap items-center gap-4">
        {!user ? <Link to="/account" className="btn btn-solid">Sign in to join</Link>
          : user.member ? <><Notice>You are a member.</Notice><button type="button" className="link min-h-11 text-sm" onClick={() => set(false)}>Leave the Society</button></>
            : <button type="button" className="btn btn-solid" onClick={() => set(true)}>Join the Society</button>}
        {error && <Notice tone="error">{error}</Notice>}
      </div>
      {exclusive.length > 0 && <section className="mt-16"><h2 className="display mb-6 text-4xl">For members</h2><ProductGrid products={exclusive} /></section>}
    </div>
  );
}
