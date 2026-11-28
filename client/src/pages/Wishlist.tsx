import { Link } from 'react-router';
import { ProductGrid } from '../components/ProductCard.tsx';
import { Empty, Meta } from '../components/ui.tsx';
import { useCatalogue, useStore } from '../lib/store.tsx';

export default function Wishlist() {
  const { products } = useCatalogue();
  const { wishlist, user } = useStore();
  const items = products.filter((p) => wishlist.includes(p.slug));
  if (!items.length) return <><Meta title="Wishlist" /><Empty title="No favourites yet"><p className="opacity-70">Tap the heart on any piece to keep it here.</p><Link to="/shop" className="btn">Discover pieces</Link></Empty></>;
  return (
    <div className="shell pb-24 pt-36"><Meta title="Wishlist" /><h1 className="display text-6xl sm:text-8xl">Wishlist</h1>
      {!user && <p className="mt-3 text-sm opacity-70">Saved on this device. <Link to="/account" className="link">Sign in</Link> to keep it across devices.</p>}
      <div className="mt-10"><ProductGrid products={items} /></div></div>
  );
}
