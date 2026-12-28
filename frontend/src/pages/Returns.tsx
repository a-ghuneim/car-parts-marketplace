import { Link } from 'react-router-dom';
import { usePageTitle } from '@/hooks/usePageTitle';
import './support.css';

export default function Returns() {
  usePageTitle('Returns');

  return (
    <section className="container page stack stack--lg support-page">
      <header className="stack">
        <h1>Returns</h1>
        <p className="lead">Please review return terms with the seller before placing an order.</p>
      </header>

      <section className="panel stack support-card">
        <h2>How return requests work</h2>
        <p>The marketplace does not currently provide a return or warranty request workflow. Return eligibility and arrangements must be discussed directly with the seller.</p>
        <p>Before ordering, check the listing details and confirm the part's condition and vehicle fitment with the seller. Vehicle compatibility shown on a listing is seller-declared.</p>
        <p>The marketplace supports cash on delivery and does not process online payments or refunds.</p>
      </section>

      <section className="panel stack support-card">
        <h2>Need help with an order?</h2>
        <p>Keep your order number and item details handy when contacting the seller through a contact channel they have shared with you.</p>
        <div className="row">
          <Link to="/orders">View your orders</Link>
          <Link to="/contact">Contact us</Link>
        </div>
      </section>
    </section>
  );
}
