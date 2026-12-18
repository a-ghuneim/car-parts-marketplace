import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, Select } from '@/components/ui';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';

export default function Register() {
  usePageTitle('Create account');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name')).trim();
    const password = String(fields.get('password'));
    const invalid: Record<string, string> = {};
    if (!name) invalid.name = 'Enter your name.';
    setErrors(invalid);
    if (Object.keys(invalid).length) return;

    setBusy(true);
    try {
      const result = await api.post<{ message: string }>('/auth/register', {
        name, password, email: fields.get('email'), role: fields.get('role'),
        phone: String(fields.get('phone')).trim() || undefined,
      });
      setMessage(result.message);
    } catch (reason) {
      if (reason instanceof ApiError) {
        setErrors(reason.status === 409 ? { email: reason.message } : { form: reason.message, ...reason.fields });
      } else {
        setErrors({ form: 'Registration failed. Please try again.' });
      }
    } finally {
      setBusy(false);
    }
  }

  return <div className="container page stack">
    <h1>Create account</h1>
    {message ? <section><p role="status">{message}</p><Link to="/login">Log in</Link></section> :
      <form className="stack" style={{ maxWidth: '28rem' }} onSubmit={submit}>
        <Input label="Name" name="name" autoComplete="name" maxLength={100} required error={errors.name} />
        <Input label="Email" type="email" name="email" autoComplete="email" maxLength={255} required error={errors.email} />
        <Input label="Password" type="password" name="password" autoComplete="new-password" minLength={8} maxLength={128} required hint="Use 8 to 128 characters." error={errors.password} />
        <Select label="Account type" name="role" required options={[{ value: 'CUSTOMER', label: 'Customer' }, { value: 'SELLER', label: 'Seller' }]} error={errors.role} />
        <Input label="Phone (optional)" type="tel" name="phone" autoComplete="tel" maxLength={20} error={errors.phone} />
        {errors.form && <p role="alert">{errors.form}</p>}
        <Button type="submit" loading={busy}>Create account</Button>
      </form>}
  </div>;
}
