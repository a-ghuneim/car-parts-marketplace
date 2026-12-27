import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button, Skeleton } from '@/components/ui';
import { useSession } from '@/context/Session';
import './orders.css';

interface CustomerOnlyProps {
  /** Why a guest should log in, such as "Log in to see your orders." */
  guestMessage: string;
  loginLabel: string;
  /** What a seller or admin is told, since only customers buy parts. */
  otherRoleMessage: string;
  children: ReactNode;
}

/** Shows its content to customers only. Guests get a login link that brings them back to this page. */
export default function CustomerOnly({ guestMessage, loginLabel, otherRoleMessage, children }: CustomerOnlyProps) {
  const { state: session } = useSession();
  const location = useLocation();
  const user = session.data?.user;

  if (session.status === 'loading') {
    return <Skeleton height={320} />;
  }
  if (!user) {
    return (
      <div className="panel stack customer-only">
        <p>{guestMessage}</p>
        <div className="row">
          <Button as={Link} to="/login" state={{ from: location.pathname + location.search }}>{loginLabel}</Button>
          <Button as={Link} to="/register" variant="secondary">Create an account</Button>
        </div>
      </div>
    );
  }
  if (user.role !== 'CUSTOMER') {
    return (
      <div className="panel customer-only">
        <p>{otherRoleMessage}</p>
      </div>
    );
  }
  return <>{children}</>;
}
