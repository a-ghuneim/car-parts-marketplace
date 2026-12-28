import { Link } from 'react-router-dom';
import { usePageTitle } from '@/hooks/usePageTitle';
import './support.css';

const teamMembers = [
  { name: 'Ahmad Ghuneim', role: 'Team Leader & Full-Stack Developer' },
  { name: 'Bilal Yassin', role: 'Full-Stack Developer' },
  { name: 'Louay Abou Merhi', role: 'Full-Stack Developer' },
];

export default function Contact() {
  usePageTitle('Contact us');

  return (
    <section className="container page stack stack--lg support-page">
      <header className="stack">
        <h1>Contact us</h1>
        <p className="lead">Meet the team behind the Car Parts Marketplace.</p>
      </header>

      <section className="panel stack support-card">
        <h2>Marketplace team</h2>
        <ul className="support-team">
          {teamMembers.map((member) => (
            <li key={member.name}>
              <strong>{member.name}</strong>
              <span>{member.role}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel stack support-card">
        <h2>Order or product question?</h2>
        <p>The marketplace does not currently offer in-app messaging or a support form. For a question about a specific listing or order, contact the seller through a contact channel they have shared with you. Include your order number when asking about an order.</p>
        <div className="row">
          <Link to="/help">Visit the help centre</Link>
          <Link to="/orders">View your orders</Link>
        </div>
      </section>
    </section>
  );
}
