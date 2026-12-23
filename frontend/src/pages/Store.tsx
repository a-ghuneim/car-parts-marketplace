import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Button, DataState, Input } from '@/components/ui';
import { useSession } from '@/context/Session';
import { api } from '@/lib/api';

export default function Store() {
  const { state: session } = useSession();
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  if (session.status !== 'success') {
    return <DataState state={session} onRetry={session.reload}>{() => null}</DataState>;
  }
  if (!session.data) {
    return <Navigate to="/login" replace />;
  }
  if (session.data.user.role !== 'SELLER') {
    return <h1>Seller account required</h1>;
  }

  const profile = session.data.seller_profile;

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const storeDetails = {
      store_name: formData.get('store_name'),
      phone: formData.get('phone'),
      location: formData.get('location'),
      description: formData.get('description') || null,
    };

    setIsSaving(true);
    try {
      if (profile) {
        await api.patch('/seller/profile', storeDetails);
      } else {
        await api.post('/seller/profile', storeDetails);
      }
      setMessage('Store profile saved.');
      session.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Save failed.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="container page stack">
      <h1>Store profile</h1>
      <p>{profile?.approval_status}</p>

      <form className="stack" onSubmit={handleSave}>
        <Input label="Store name" name="store_name" defaultValue={profile?.store_name} required maxLength={150} />
        <Input label="Phone" name="phone" defaultValue={profile?.phone} required maxLength={20} />
        <Input label="Location" name="location" defaultValue={profile?.location} required maxLength={255} />
        <label>Description<textarea name="description" defaultValue={profile?.description ?? ''} /></label>
        <Button type="submit" loading={isSaving}>Save store</Button>
      </form>

      <p role="status">{message}</p>
    </section>
  );
}
