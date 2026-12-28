import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, PasswordInput, Select } from '@/components/ui';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';

export default function Register() {
  usePageTitle('Create account');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') ?? '').trim();

    // A name made of spaces can pass the browser's required check.
    if (!name) {
      setErrors({ name: 'Enter your name.' });
      return;
    }

    const phone = String(formData.get('phone') ?? '').trim();
    const password = String(formData.get('password') ?? '');
    const confirmPassword = String(formData.get('confirmPassword') ?? '');

    if (password !== confirmPassword) {
      setErrors({ confirmPassword: 'Passwords do not match.' });
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const response = await api.post<{ message: string }>('/auth/register', {
        name,
        email: formData.get('email'),
        password,
        confirmPassword,
        role: formData.get('role'),
        // JSON leaves out this field when the phone number is blank.
        phone: phone || undefined,
      });
      setSuccessMessage(response.message);
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setErrors({ form: 'Registration failed. Please try again.' });
      } else if (error.status === 409) {
        setErrors({ email: error.message });
      } else {
        setErrors({ form: error.message, ...error.fields });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="container page account-page">
      <section className="panel stack stack--lg">
        <h1>Create account</h1>

        {successMessage ? (
          <div className="stack">
            <p role="status">{successMessage}</p>
            <Button as={Link} to="/login">Log in</Button>
          </div>
        ) : (
          <form className="stack" onSubmit={handleSubmit}>
            <Input
              label="Name"
              name="name"
              autoComplete="name"
              maxLength={100}
              required
              error={errors.name}
            />
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={255}
              required
              error={errors.email}
            />
            <PasswordInput
              label="Password"
              name="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              hint="Use 8 to 128 characters."
              error={errors.password}
            />
            <PasswordInput
              label="Confirm password"
              name="confirmPassword"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              error={errors.confirmPassword}
            />
            <Select
              label="Account type"
              name="role"
              required
              options={[
                { value: 'CUSTOMER', label: 'Customer' },
                { value: 'SELLER', label: 'Seller' },
              ]}
              error={errors.role}
            />
            <Input
              label="Phone (optional)"
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={20}
              error={errors.phone}
            />

            {errors.form && <p className="form-message" role="alert">{errors.form}</p>}
            <Button type="submit" loading={isSubmitting}>
              Create account
            </Button>
          </form>
        )}
      </section>
    </div>
  );
}
