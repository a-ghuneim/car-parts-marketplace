import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="container page stack">
      <h1>Page not found</h1>
      <p className="lead">The address may have a typo, or the page may have moved.</p>
      <div className="row">
        <Button as={Link} to="/shop">Shop parts</Button>
        <Button as={Link} to="/" variant="secondary">Go to the home page</Button>
      </div>
    </div>
  );
}
