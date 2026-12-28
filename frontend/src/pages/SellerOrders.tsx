import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/ui';
import { money } from '@/lib/format';
import { formatOrderDate, sellerOrderStatuses, type SellerOrderDetail } from '@/lib/orders';
import ManagementList from './ManagementList';

export default function SellerOrders() {
  return (
    <ManagementList<SellerOrderDetail>
      title="Received orders"
      path="/seller/orders"
      showSearch={false}
      filters={[{ name: 'status', label: 'Status', options: [...sellerOrderStatuses] }]}
      columns={[
        {
          label: 'Order',
          className: 'table-primary',
          cell: (order) => <Link to={`/dashboard/orders/${order.id}`}>Order #{order.order_id}</Link>,
        },
        { label: 'Placed', cell: (order) => formatOrderDate(order.created_at) },
        { label: 'Recipient', cell: (order) => order.recipient_name },
        { label: 'Subtotal', cell: (order) => money(Number(order.subtotal)) },
        { label: 'Status', cell: (order) => <StatusBadge status={order.status} /> },
      ]}
    />
  );
}
