import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Button, DataState, Input, StatusBadge, Textarea } from '@/components/ui';
import { storeStatusMessage, useSession } from '@/context/Session';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';

export default function Store({ dashboard = false }: { dashboard?: boolean }) {
  const { state: session } = useSession();
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  usePageTitle('Store profile');
  const pageClass = dashboard ? 'form-panel stack stack--lg' : 'container page account-page';

  if (session.status !== 'success') {
    return (
      <div className={pageClass}>
        <div className="panel"><DataState state={session} onRetry={session.reload}>{() => null}</DataState></div>
      </div>
    );
  }
  if (!session.data) {
    return <Navigate to="/login" replace />;
  }
  if (session.data.user.role !== 'SELLER') {
    return <div className={pageClass}><div className="panel"><h1>Seller account required</h1></div></div>;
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
      setMessage(profile ? 'Store profile saved.' : 'Store profile sent. An administrator will review it.');
      session.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Save failed.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className={pageClass}>
      <section className={dashboard ? 'stack stack--lg' : 'panel stack stack--lg'}>
        <header className="account-page__heading">
          <h1>Store profile</h1>
          {profile && <StatusBadge status={profile.approval_status} />}
        </header>
        {profile?.approval_status !== 'APPROVED' && <p className="lead">{storeStatusMessage(profile?.approval_status)}</p>}
        <form className={dashboard ? 'panel stack' : 'stack'} onSubmit={handleSave}>
          <Input label="Store name" name="store_name" defaultValue={profile?.store_name} required maxLength={150} />
          <Input label="Phone" name="phone" defaultValue={profile?.phone} required maxLength={20} />
          <Input label="Location" name="location" defaultValue={profile?.location} required maxLength={255} />
          <Textarea label="Description" name="description" defaultValue={profile?.description ?? ''} />
          <div className="row"><Button type="submit" loading={isSaving}>Save store</Button></div>
          <p className="form-message" role="status">{message}</p>
        </form>
      </section>
    </div>
  );
}
