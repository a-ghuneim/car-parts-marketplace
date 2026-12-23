import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Button, DataState, Input } from '@/components/ui';
import { useSession } from '@/context/Session';
import { api } from '@/lib/api';

export default function Profile() {
  const { state: session } = useSession();
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const profileChanges = {
      name: formData.get('name'),
      phone: formData.get('phone') || null,
    };

    setIsSaving(true);
    try {
      await api.patch('/users/me', profileChanges);
      setMessage('Profile updated.');
      session.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Update failed.');
    } finally {
      setIsSaving(false);
    }
  }

  if (session.status !== 'success') {
    return <DataState state={session} onRetry={session.reload}>{() => null}</DataState>;
  }
  if (!session.data) {
    return <Navigate to="/login" replace />;
  }

  const { user } = session.data;
  return (
    <main className="container page stack">
      <h1>Personal profile</h1>
      <p>{user.email}</p>

      <form onSubmit={handleSave} className="stack">
        <Input label="Name" name="name" defaultValue={user.name} required maxLength={100} />
        <Input label="Phone" name="phone" defaultValue={user.phone ?? ''} maxLength={20} />
        <Button type="submit" loading={isSaving}>Save profile</Button>
      </form>

      <p role="status">{message}</p>
      <Link to="/">Marketplace</Link>
    </main>
  );
}
