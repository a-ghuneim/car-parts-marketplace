import { Outlet } from 'react-router-dom';
import Footer from '@/components/layout/Footer';
import Navbar from '@/components/layout/Navbar';
import PageTransition from '@/components/layout/PageTransition';
import { CategoriesProvider } from '@/context/CategoriesContext';
import './layouts.css';
import { useCart } from '@/context/useCart';

/** Public pages: navbar on top, footer held to the bottom on short pages. */
export default function MarketplaceLayout() {
  const {lines}=useCart();
  return (
    <CategoriesProvider>
      <div className="shell">
        <a className="skip-link" href="#main">Skip to content</a>
        <Navbar cartCount={lines.reduce((sum,row)=>sum+row.quantity,0)}/>
        <main id="main" className="shell__main" tabIndex={-1}>
          <PageTransition><Outlet /></PageTransition>
        </main>
        <Footer />
      </div>
    </CategoriesProvider>
  );
}
