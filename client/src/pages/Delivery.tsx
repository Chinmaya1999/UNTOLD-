import { Meta } from '../components/ui.tsx';
import { useCatalogue } from '../lib/store.tsx';

export default function Delivery() {
  const { settings } = useCatalogue();
  return (
    <div className="shell mx-auto max-w-3xl pb-24 pt-40"><Meta title="Delivery & returns" />
      {([['h1', 'Delivery', settings.shippingPolicy], ['h2', 'Returns', settings.returnPolicy]] as const).map(([Heading, t, body]) => (
        <section key={t} className="mb-14"><Heading className="display text-5xl sm:text-7xl">{t}</Heading><p className="mt-5 whitespace-pre-line leading-relaxed opacity-80">{body || `Our ${t.toLowerCase()} policy has not been published yet.`}</p></section>
      ))}
    </div>
  );
}
