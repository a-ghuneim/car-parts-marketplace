import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import CustomerOnly from '@/components/orders/CustomerOnly';
import OrderDetails from '@/components/orders/OrderDetails';
import { Button, DataState, Skeleton } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { formatOrderDateTime, type CustomerOrderDetail } from '@/lib/orders';
import '@/components/orders/orders.css';

export default function OrderDetail() {
  const { id = '' } = useParams();
  // Only whole positive numbers are order IDs; anything else cannot be an order.
  const orderId = /^[1-9]\d*$/.test(id) ? id : null;
  const title = orderId ? `Order #${orderId}` : 'Order not found';
  usePageTitle(title);

  return (
    <section className="container page stack stack--lg">
      <div className="order-page__heading">
        <Link to="/orders" className="order-back-link">← All orders</Link>
        <h1>{title}</h1>
      </div>
      <CustomerOnly
        guestMessage="Log in with your customer account to see this order."
        loginLabel="Log in to see this order"
        otherRoleMessage="Order history is for customer accounts. Sellers find the orders they received in their dashboard."
      >
        {orderId ? <CustomerOrder orderId={orderId} /> : <OrderNotFound />}
      </CustomerOnly>
    </section>
  );
}

function CustomerOrder({ orderId }: { orderId: string }) {
  const load = useCallback(
    async (signal: AbortSignal) => (await api.get<{ data: CustomerOrderDetail }>(`/orders/${orderId}`, { signal })).data,
    [orderId],
  );
  const order = useAsync(load);

  // The server answers 404 both for a missing order and for another customer's order.
  if (order.status === 'error' && order.error instanceof ApiError && order.error.status === 404) {
    return <OrderNotFound />;
  }

  return (
    <DataState state={order} onRetry={order.reload} skeleton={<Skeleton height={360} />}>
      {(placedOrder) => (
        <div className="panel stack order-page">
          <div className="row">
            <p className="order-page__date">Placed {formatOrderDateTime(placedOrder.created_at)}</p>
            <Button size="sm" variant="ghost" onClick={order.reload}>Refresh status</Button>
          </div>
          <OrderDetails order={placedOrder} />
        </div>
      )}
    </DataState>
  );
}

function OrderNotFound() {
  return (
    <div className="panel stack customer-only">
      <p>We could not find this order in your account. Check the link or open it from your order list.</p>
      <div className="row"><Button as={Link} to="/orders">See your orders</Button></div>
    </div>
  );
}
