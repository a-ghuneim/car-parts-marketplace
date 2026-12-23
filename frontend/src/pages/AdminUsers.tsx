import { useState } from 'react';
import { api } from '@/lib/api';
import ManagementList, { ConfirmAction } from './ManagementList';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
}

export default function AdminUsers() {
  const [message, setMessage] = useState('');

  function statusAction(user: User, reload: () => void) {
    if (user.role === 'ADMIN') {
      return null;
    }

    const isActive = user.status === 'ACTIVE';
    const actionLabel = isActive ? 'Suspend' : 'Reactivate';
    const nextStatus = isActive ? 'SUSPENDED' : 'ACTIVE';

    async function updateStatus() {
      await api.patch(`/admin/users/${user.id}/status`, { status: nextStatus });
      setMessage(`Updated ${user.name}`);
      reload();
    }

    return <ConfirmAction label={`${actionLabel} ${user.name}`} onConfirm={updateStatus} />;
  }

  return (
    <>
      <ManagementList<User>
        title="Users"
        path="/admin/users"
        filters={{ role: ['CUSTOMER', 'SELLER', 'ADMIN'], status: ['ACTIVE', 'SUSPENDED'] }}
        headings={['Name', 'Email', 'Role', 'Status']}
        cells={(user) => [user.name, user.email, user.role, user.status]}
        actions={statusAction}
      />
      <p role="status">{message}</p>
    </>
  );
}
