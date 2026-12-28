import { Link } from 'react-router-dom';
import { usePageTitle } from '@/hooks/usePageTitle';
import './support.css';

export default function HelpCentre() {
  usePageTitle('Help centre');

  return (
    <section className="container page stack stack--lg support-page">
      <header className="stack">
        <h1>Help centre</h1>
        <p className="lead">Helpful information for finding parts, placing an order and managing your account.</p>
      </header>

      <div className="support-grid">
        <section className="panel stack support-card">
          <h2>Find the right part</h2>
          <p>Browse by category or filter by part name, condition, price and vehicle. Vehicle compatibility is provided by sellers, so confirm fitment with the seller before buying.</p>
          <Link to="/shop">Browse parts</Link>
        </section>

        <section className="panel stack support-card">
          <h2>Cart and checkout</h2>
          <p>Your cart is saved in this browser. Sign in with a customer account to place an order. Cash on delivery is the available payment method.</p>
          <Link to="/cart">View your cart</Link>
        </section>

        <section className="panel stack support-card">
          <h2>Orders</h2>
          <p>Sign in to review your order history and the latest status updates. If a checkout result is unclear, check your orders before trying again.</p>
          <Link to="/orders">View your orders</Link>
        </section>

        <section className="panel stack support-card">
          <h2>Returns</h2>
          <p>Return arrangements are handled outside the marketplace. Review the seller's terms before ordering.</p>
          <Link to="/returns">Read about returns</Link>
        </section>
      </div>
    </section>
  );
}
