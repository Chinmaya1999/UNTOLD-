import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { Img, Meta, Parallax, Reveal, SplitText } from '../components/ui.tsx';
import { useCatalogue } from '../lib/store.tsx';

export default function Stories() {
  const { content: { stories }, products } = useCatalogue();
  const { hash } = useLocation();
  useEffect(() => { if (hash) requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView()); }, [hash]);
  return (
    <div className="pt-36">
      <Meta title="Stories" description="Behind the artwork." />
      <header className="shell pb-12"><SplitText as="h1" text="Behind the artwork" className="display text-6xl sm:text-9xl" />
        <nav aria-label="Stories" className="mt-8 flex flex-wrap gap-2">{stories.items.map((s) => <a key={s.slug} href={`#${s.slug}`} className="min-h-11 content-center border border-current/30 px-4 text-sm hover:bg-bone hover:text-ink">{s.title}</a>)}</nav></header>
      {stories.items.map((s, i) => (
        <article key={s.slug} id={s.slug} className={`scroll-mt-24 overflow-x-clip py-20 ${i % 2 ? 'bg-bone text-ink' : ''}`}>
          <div className="shell grid items-center gap-10 md:grid-cols-12">
            <Reveal className={`grid gap-5 md:col-span-5 ${i % 2 ? 'md:order-2' : ''}`}>
              <p className="wide opacity-60">Story {String(i + 1).padStart(2, '0')}</p><h2 className="display break-words text-6xl lg:text-8xl">{s.title}</h2>
              {s.quote && <blockquote className="editorial text-3xl italic">“{s.quote}”</blockquote>}
              <p className="max-w-md leading-relaxed opacity-80">{s.body}</p>
              <ul className="flex flex-wrap gap-4 text-sm">{s.products.map((slug) => { const p = products.find((x) => x.slug === slug); return p && <li key={slug}><Link to={`/product/${slug}`} className="link">{p.name}</Link></li>; })}</ul>
            </Reveal>
            <div className="grid grid-cols-2 items-center gap-4 md:col-span-7">{s.images.slice(0, 2).map((src, j) => <Parallax key={src} amount={j ? 55 : 15}><div className="plate"><Img src={src} alt={`${s.title}, view ${j + 1}`} sizes="30vw" className="w-full" /></div></Parallax>)}</div>
          </div>
        </article>
      ))}
    </div>
  );
}
