import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Input } from '@/components/ui';
import { dashboardPath, landingPath, useSession } from '@/context/Session';
import { usePageTitle } from '@/hooks/usePageTitle';
import { ApiError } from '@/lib/api';

// Pages a customer may be sent back to after logging in, such as checkout from the cart.
// Each pattern matches the whole path, so a crafted "from" value cannot lead anywhere else.
const customerReturnPages = [/^\/checkout$/, /^\/orders(\?page=\d+)?$/, /^\/orders\/\d+$/];

export default function Login() {
  usePageTitle('Log in');
  const { login } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') ?? '');
    const password = String(formData.get('password') ?? '');

    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const session = await login(email, password);
      const dashboard = dashboardPath(session);
      const requestedPage = location.state?.from;
      const isCustomerReturnPage = session.user.role === 'CUSTOMER'
        && typeof requestedPage === 'string'
        && customerReturnPages.some((pattern) => pattern.test(requestedPage));
      // Return to the requested page only if it is part of this user's dashboard.
      if (dashboard && typeof requestedPage === 'string' && (
        requestedPage === dashboard ||
        requestedPage.startsWith(dashboard + '/') ||
        requestedPage.startsWith(dashboard + '?')
      )) {
        navigate(requestedPage, { replace: true });
      } else if (isCustomerReturnPage) {
        navigate(requestedPage, { replace: true });
      } else {
        navigate(landingPath(session), { replace: true });
      }
    } catch (error) {
      // A suspended account gets the server's own message; any other failure keeps the general one.
      const suspended = error instanceof ApiError && error.code === 'ACCOUNT_SUSPENDED';
      setErrorMessage(suspended ? error.message : 'Unable to log in. Check your email and password and try again.');
      setIsSubmitting(false);
    }
  }

  return (
    <div className="container page account-page">
      <section className="panel stack stack--lg">
        <h1>Log in</h1>
        <form className="stack" onSubmit={handleSubmit}>
          <Input label="Email" name="email" type="email" autoComplete="username" required />
          <Input label="Password" name="password" type="password" autoComplete="current-password" required />
          {errorMessage && <p className="form-message" role="alert">{errorMessage}</p>}
          <Button type="submit" loading={isSubmitting}>Log in</Button>
        </form>
      </section>
    </div>
  );
}
