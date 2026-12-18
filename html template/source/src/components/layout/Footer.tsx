import { Link } from 'react-router-dom';
import { BRAND } from '@/config/brand';
import { footerColumns } from '@/config/navigation';
import Brand from './Brand';
import RollingWheel from './RollingWheel';
import './footer.css';

export default function Footer() {
  return (
    <footer className="footer on-ink">
      <RollingWheel />
      <div className="footer__road" aria-hidden="true" />

      <div className="container footer__grid">
        <div className="footer__about">
          <Brand />
          <p>{BRAND.tagline} Buy new and used car parts from sellers you can rate and message.</p>
        </div>

        {footerColumns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="footer__title">{column.title}</h2>
            <ul>
              {column.links.map((link) => (
                <li key={link.to}><Link to={link.to}>{link.label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="container footer__bar">
        <small>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</small>
      </div>
    </footer>
  );
}
