import { StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import ManagementList, { ConfirmAction } from './ManagementList';

interface SellerApplication {
  id: number;
  store_name: string;
  location: string;
  approval_status: string;
  user: {
    name: string;
    email: string;
    status: string;
  };
}

function approvalActions(seller: SellerApplication, reload: () => void) {
  const canApprove = seller.approval_status !== 'APPROVED' && seller.user.status === 'ACTIVE';
  const canReject = seller.approval_status !== 'REJECTED';

  async function updateApproval(approvalStatus: 'APPROVED' | 'REJECTED') {
    await api.patch(`/admin/sellers/${seller.id}/approval`, { approval_status: approvalStatus });
    reload();
  }

  return [
    canApprove && (
      <ConfirmAction
        key="approve"
        label="Approve"
        subject={seller.store_name}
        onConfirm={() => updateApproval('APPROVED')}
      />
    ),
    canReject && (
      <ConfirmAction
        key="reject"
        label="Reject"
        subject={seller.store_name}
        onConfirm={() => updateApproval('REJECTED')}
      />
    ),
  ];
}

export default function AdminSellers() {
  return (
    <ManagementList<SellerApplication>
      title="Seller applications"
      path="/admin/sellers"
      filters={[{ name: 'approval_status', label: 'Approval', options: ['PENDING', 'APPROVED', 'REJECTED'] }]}
      columns={[
        { label: 'Store', className: 'table-primary', cell: (seller) => seller.store_name },
        { label: 'Location', cell: (seller) => seller.location },
        { label: 'Seller', cell: (seller) => seller.user.name },
        { label: 'Email', cell: (seller) => seller.user.email },
        { label: 'Account', cell: (seller) => <StatusBadge status={seller.user.status} /> },
        { label: 'Approval', cell: (seller) => <StatusBadge status={seller.approval_status} /> },
      ]}
      actions={approvalActions}
    />
  );
}
