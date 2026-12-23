import { useState } from 'react';
import { StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { formatEnumLabel } from '@/lib/format';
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

    return <ConfirmAction label={actionLabel} subject={user.name} onConfirm={updateStatus} />;
  }

  return (
    <div className="stack">
      <ManagementList<User>
        title="Users"
        path="/admin/users"
        filters={[
          { name: 'role', label: 'Role', options: ['CUSTOMER', 'SELLER', 'ADMIN'] },
          { name: 'status', label: 'Status', options: ['ACTIVE', 'SUSPENDED'] },
        ]}
        columns={[
          { label: 'Name', className: 'table-primary', cell: (user) => user.name },
          { label: 'Email', cell: (user) => user.email },
          { label: 'Role', cell: (user) => formatEnumLabel(user.role) },
          { label: 'Status', cell: (user) => <StatusBadge status={user.status} /> },
        ]}
        actions={statusAction}
      />
      <p className="form-message" role="status">{message}</p>
    </div>
  );
}
