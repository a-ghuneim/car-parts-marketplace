import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Button, DataState, Input } from '@/components/ui';
import { useSession } from '@/context/Session';
import { api } from '@/lib/api';

export default function Profile() {
  const { state } = useSession();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await api.patch('/users/me', { name: fields.get('name'), phone: fields.get('phone') || null });
      setMessage('Profile updated.');
      state.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Update failed.'); }
    finally { setBusy(false); }
  }
  if (state.status !== 'success') return <DataState state={state} onRetry={state.reload}>{() => null}</DataState>;
  if (!state.data) return <Navigate to="/login" replace />;
  const { user } = state.data;
  return <main className="container page stack"><h1>Personal profile</h1><p>{user.email}</p>
    <form onSubmit={save} className="stack">
      <Input label="Name" name="name" defaultValue={user.name} required maxLength={100}/>
      <Input label="Phone" name="phone" defaultValue={user.phone ?? ''} maxLength={20}/>
      <Button type="submit" loading={busy}>Save profile</Button>
    </form><p role="status">{message}</p><Link to="/">Marketplace</Link></main>;
}
