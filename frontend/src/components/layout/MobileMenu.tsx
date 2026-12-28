import { m } from 'motion/react';
import type { CSSProperties } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Button } from '@/components/ui';
import { mainNav } from '@/config/navigation';
import { easeOut } from '@/lib/motion';
import { dashboardPath, useSession } from '@/context/Session';
import LogoutButton from './LogoutButton';

interface MobileMenuProps {
  onNavigate: () => void;
}

const links = [...mainNav, { to: '/cart', label: 'Cart' }];

/** Full-height menu for phones and tablets. */
export default function MobileMenu({ onNavigate }: MobileMenuProps) {
  const { state } = useSession();
  const user = state.data?.user;
  const dashboard = dashboardPath(state.data);
  return (
    <m.div
      id="mobile-menu"
      className="mobile-menu on-brand"
      initial={{ clipPath: 'inset(0 0 100% 0)' }}
      animate={{ clipPath: 'inset(0 0 0% 0)' }}
      exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: 0.22, ease: easeOut } }}
      transition={{ duration: 0.45, ease: easeOut }}
    >
      <nav aria-label="Main">
        {links.map((link, index) => (
          <NavLink key={link.to} to={link.to} className="mobile-menu__link" style={{ '--i': index } as CSSProperties} onClick={onNavigate}>
            {link.label}
          </NavLink>
        ))}
      </nav>
      <div className="mobile-menu__account">
        {user ? (
          <>
            {user.role === 'CUSTOMER' && <Link to="/orders" onClick={onNavigate}>My orders</Link>}
            <Link to="/profile" onClick={onNavigate}>Profile</Link>
            {dashboard && (
              <Button as={Link} to={dashboard} variant="dark" size="lg" fullWidth onClick={onNavigate}>
                Go to your dashboard
              </Button>
            )}
            <LogoutButton />
          </>
        ) : (
          <>
            <Button as={Link} to="/register" variant="dark" size="lg" fullWidth onClick={onNavigate}>Create account</Button>
            <Button as={Link} to="/login" variant="secondary" size="lg" fullWidth onClick={onNavigate}>Log in</Button>
          </>
        )}
      </div>
    </m.div>
  );
}
