import { Link, Navigate, useLocation } from 'react-router-dom';
import { Button, DataState } from '@/components/ui';
import { adminNav, sellerNav } from '@/config/navigation';
import { dashboardPath, storeStatusMessage, useSession } from '@/context/Session';
import { usePageTitle } from '@/hooks/usePageTitle';
import DashboardLayout from './DashboardLayout';

export default function ProtectedLayout({ admin = false }: { admin?: boolean }) {
  const { state: session } = useSession();
  const location = useLocation();
  const requiredDashboard = admin ? '/admin' : '/dashboard';
  const accessDenied = Boolean(session.data && dashboardPath(session.data) !== requiredDashboard);
  usePageTitle(accessDenied ? 'Access denied' : undefined);

  if (session.status !== 'success') {
    return (
      <main className="container page">
        <DataState state={session} onRetry={session.reload}>{() => null}</DataState>
      </main>
    );
  }

  if (!session.data) {
    const requestedPage = location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from: requestedPage }} />;
  }

  const { user, seller_profile: store } = session.data;
  if (accessDenied) {
    const sellerWaiting = !admin && user.role === 'SELLER';

    return (
      <main className="container page account-page">
        <section className="panel stack">
          <h1>{sellerWaiting ? 'Your store is not approved yet' : 'Access denied'}</h1>
          <p>{sellerWaiting ? storeStatusMessage(store?.approval_status) : 'Your account does not have access to this dashboard.'}</p>
          <div className="row">
            {sellerWaiting
              ? <Button as={Link} to="/sell">{store ? 'View store profile' : 'Create store profile'}</Button>
              : <Button as={Link} to="/">Back to marketplace</Button>}
          </div>
        </section>
      </main>
    );
  }

  return (
    <DashboardLayout
      user={user}
      navItems={admin ? adminNav : sellerNav}
      heading={admin ? 'Admin' : 'Seller dashboard'}
    />
  );
}
