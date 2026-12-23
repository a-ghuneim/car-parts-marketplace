import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="container page stack stack--lg">
      <h1>Page not found</h1>
      <div className="panel form-panel stack">
        <p>The address may have a typo, or the page may have moved.</p>
        <div className="row">
          <Button as={Link} to="/categories">Browse categories</Button>
          <Button as={Link} to="/" variant="secondary">Go to the home page</Button>
        </div>
      </div>
    </div>
  );
}
