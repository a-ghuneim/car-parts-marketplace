import { Link, Navigate, useLocation } from 'react-router-dom';
import { Button, DataState } from '@/components/ui';
import { adminNav, sellerNav } from '@/config/navigation';
import { dashboardPath, useSession } from '@/context/Session';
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

  const { user } = session.data;
  if (accessDenied) {
    const needsApproval = !admin && user.role === 'SELLER';
    const message = needsApproval
      ? 'Seller approval is required to open this dashboard.'
      : 'Your account does not have access to this dashboard.';

    return (
      <main className="container page account-page">
        <section className="panel stack">
          <h1>Access denied</h1>
          <p>{message}</p>
          <div className="row"><Button as={Link} to="/">Back to marketplace</Button></div>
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
