import { Link } from 'react-router';
import { Img, Meta, Reveal, SplitText } from '../components/ui.tsx';
import { orderIn } from '../lib/search.ts';
import { useCatalogue } from '../lib/store.tsx';

export default function Collections() {
  const { collections, products } = useCatalogue();
  return (
    <div className="shell pb-24 pt-36">
      <Meta title="Collections" description="Every UNTOLD collection." />
      <SplitText as="h1" text="The collections" className="display text-6xl sm:text-9xl" />
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 md:mt-12 md:gap-4 lg:grid-cols-6">
        {collections.map((c, i) => (
          <li key={c.slug} className={i % 5 < 2 ? 'lg:col-span-3' : 'lg:col-span-2'}>
            <Reveal className="h-full">
              <Link to={`/collections/${c.slug}`} className="group relative flex h-[22rem] flex-col md:h-[30rem] justify-end overflow-hidden p-6" style={{ background: c.theme.bg, color: c.theme.fg }}>
                <div className={`absolute inset-x-6 top-6 bottom-32 transition duration-700 ease-out-expo group-hover:scale-105 ${c.hero.includes('-cut') ? '' : 'plate'}`}><Img src={c.hero} alt="" className="size-full object-contain" /></div>
                <p className="wide relative" style={{ color: c.theme.accent }}>{String(c.number).padStart(2, '0')} · {orderIn(c, products).length} pieces</p>
                <h2 className="display relative mt-2 text-3xl sm:text-4xl">{c.name}</h2>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </div>
  );
}
