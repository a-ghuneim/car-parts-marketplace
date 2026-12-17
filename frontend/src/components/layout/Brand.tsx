import { Link } from 'react-router-dom';
import { BRAND } from '@/config/brand';
import './brand.css';

/** Logo: a nut threaded on a centre line. It turns one flat on hover. */
export default function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" className="brand" aria-label={`${BRAND.name} home`} onClick={onClick}>
      <svg className="brand__mark" viewBox="0 0 44 32" width="44" height="32" aria-hidden="true">
        <path className="brand__line" d="M0 16h44" />
        <g className="brand__nut">
          <path d="M22 3.5 32.8 9.75v12.5L22 28.5l-10.8-6.25V9.75z" />
          <circle cx="22" cy="16" r="5" />
        </g>
      </svg>
      <span className="brand__name">{BRAND.name}</span>
    </Link>
  );
}
