import { Link, Navigate, useLocation } from 'react-router-dom';
import { Button, DataState } from '@/components/ui';
import { dashboardPath, useSession } from '@/context/Session';
import { adminNav, sellerNav } from '@/config/navigation';
import DashboardLayout from './DashboardLayout';

export default function ProtectedLayout({ admin = false }: { admin?: boolean }) {
  const { state } = useSession();
  const location = useLocation();
  if (state.status !== 'success') {
    return <main className="container page"><DataState state={state} onRetry={state.reload}>{() => null}</DataState></main>;
  }
  if (!state.data) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (dashboardPath(state.data) !== (admin ? '/admin' : '/dashboard')) {
    return <main className="container page stack"><h1>Access denied</h1>
      <p>{!admin && state.data.user.role === 'SELLER' ? 'Seller approval is required to open this dashboard.' : 'Your account does not have access to this dashboard.'}</p>
      <Button as={Link} to="/">Back to marketplace</Button></main>;
  }
  return <DashboardLayout user={state.data.user} navItems={admin ? adminNav : sellerNav} heading={admin ? 'Admin' : 'Seller dashboard'} />;
}
