import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Input } from '@/components/ui';
import { useSession } from '@/context/Session';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function Login() {
  usePageTitle('Log in');
  const { login } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const dashboard = await login(String(fields.get('email')), String(fields.get('password')));
      const from = location.state?.from;
      const returnToDashboard = dashboard && typeof from === 'string' &&
        (from === dashboard || from.startsWith(dashboard + '/') || from.startsWith(dashboard + '?'));
      navigate(returnToDashboard ? from : dashboard ?? '/', { replace: true });
    } catch {
      setError('Unable to log in. Check your email and password and try again.');
      setBusy(false);
    }
  }
  return <div className="container page stack"><h1>Log in</h1>
    <form className="stack" style={{ maxWidth: '28rem' }} onSubmit={submit}>
      <Input label="Email" name="email" type="email" autoComplete="username" required />
      <Input label="Password" name="password" type="password" autoComplete="current-password" required />
      {error && <p role="alert">{error}</p>}
      <Button type="submit" loading={busy}>Log in</Button>
    </form></div>;
}
