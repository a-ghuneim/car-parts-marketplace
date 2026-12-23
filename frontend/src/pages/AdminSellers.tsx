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
        label={`Approve ${seller.store_name}`}
        onConfirm={() => updateApproval('APPROVED')}
      />
    ),
    canReject && (
      <ConfirmAction
        key="reject"
        label={`Reject ${seller.store_name}`}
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
      filters={{ approval_status: ['PENDING', 'APPROVED', 'REJECTED'] }}
      headings={['Store', 'Location', 'Seller', 'Email', 'Account', 'Approval']}
      cells={(seller) => [
        seller.store_name,
        seller.location,
        seller.user.name,
        seller.user.email,
        seller.user.status,
        seller.approval_status,
      ]}
      actions={approvalActions}
    />
  );
}
