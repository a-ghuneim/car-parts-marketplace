import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/ui';
import { money } from '@/lib/format';
import { formatOrderDate, sellerOrderStatuses, type AdminOrderSummary } from '@/lib/orders';
import '@/components/orders/orders.css';
import ManagementList from './ManagementList';

export default function AdminOrders() {
  return (
    <ManagementList<AdminOrderSummary>
      title="Marketplace orders"
      path="/admin/orders"
      showSearch={false}
      filters={[{ name: 'status', label: 'Seller status', options: [...sellerOrderStatuses] }]}
      columns={[
        {
          label: 'Order',
          className: 'table-primary',
          cell: (order) => <Link to={`/admin/orders/${order.id}`}>Order #{order.id}</Link>,
        },
        { label: 'Placed', cell: (order) => formatOrderDate(order.created_at) },
        { label: 'Customer', cell: (order) => order.customer.name },
        { label: 'Payable', cell: (order) => money(Number(order.payable_amount)) },
        {
          label: 'Seller statuses',
          cell: (order) => (
            <ul className="order-management__sellers">
              {order.seller_orders.map((portion) => (
                <li key={portion.id}>{portion.seller.store_name} <StatusBadge status={portion.status} /></li>
              ))}
            </ul>
          ),
        },
      ]}
    />
  );
}
