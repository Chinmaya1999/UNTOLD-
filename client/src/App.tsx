import { Component, lazy, Suspense, useCallback, useState, type ReactNode } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import type { Product } from '../../shared/types.ts';
import { Layout } from './components/Layout.tsx';
import { QuickViewContext } from './components/ProductCard.tsx';
import { QuickView } from './components/QuickView.tsx';
import { Empty, Wordmark } from './components/ui.tsx';
import { useStore } from './lib/store.tsx';
import Home from './pages/Home.tsx';

const Shop = lazy(() => import('./pages/Shop.tsx'));
const Collections = lazy(() => import('./pages/Collections.tsx'));
const Collection = lazy(() => import('./pages/Collection.tsx'));
const ProductPage = lazy(() => import('./pages/ProductPage.tsx'));
const Showroom = lazy(() => import('./pages/Showroom.tsx'));
const Runway = lazy(() => import('./pages/Runway.tsx'));
const Stories = lazy(() => import('./pages/Stories.tsx'));
const Studio = lazy(() => import('./pages/Studio.tsx'));
const Society = lazy(() => import('./pages/Society.tsx'));
const Cart = lazy(() => import('./pages/Cart.tsx'));
const Checkout = lazy(() => import('./pages/Checkout.tsx'));
const OrderPage = lazy(() => import('./pages/Order.tsx'));
const Account = lazy(() => import('./pages/Account.tsx'));
const Wishlist = lazy(() => import('./pages/Wishlist.tsx'));
const Delivery = lazy(() => import('./pages/Delivery.tsx'));
const Admin = lazy(() => import('./admin/Admin.tsx'));

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <Empty title="Something broke"><p className="opacity-70">Reload the page to try again.</p><button type="button" className="btn" onClick={() => location.reload()}>Reload</button></Empty>
      : this.props.children;
  }
}

const Loading = () => <div className="grid min-h-svh place-items-center" role="status" aria-label="Loading"><Wordmark className="w-40 animate-pulse" /></div>;

export default function App() {
  const { data, error, reload } = useStore();
  const { pathname } = useLocation();
  const [quick, setQuick] = useState<{ product: Product; colour?: string } | null>(null);
  const showQuick = useCallback((product: Product, colour?: string) => setQuick({ product, colour }), []);

  if (pathname.startsWith('/admin')) return <Boundary><Suspense fallback={<Loading />}><Admin /></Suspense></Boundary>;
  if (!data) return error
    ? <Empty title="We’ll be right back"><p className="opacity-70" role="alert">{error}</p><button type="button" className="btn" onClick={reload}>Try again</button></Empty>
    : <Loading />;

  return (
    <QuickViewContext.Provider value={showQuick}>
      <Layout>
        <Boundary key={pathname}>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/collections" element={<Collections />} />
              <Route path="/collections/:slug" element={<Collection />} />
              <Route path="/product/:slug" element={<ProductPage />} />
              <Route path="/showroom" element={<Showroom />} />
              <Route path="/runway" element={<Runway />} />
              <Route path="/stories" element={<Stories />} />
              <Route path="/studio" element={<Studio />} />
              <Route path="/society" element={<Society />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/order/:number" element={<OrderPage />} />
              <Route path="/account" element={<Account />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/delivery" element={<Delivery />} />
              <Route path="*" element={<Empty title="Untold territory"><p className="opacity-70">This page does not exist.</p><Link to="/" className="btn">Go home</Link></Empty>} />
            </Routes>
          </Suspense>
        </Boundary>
      </Layout>
      <QuickView item={quick} onClose={() => setQuick(null)} />
    </QuickViewContext.Provider>
  );
}
