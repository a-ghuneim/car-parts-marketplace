import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import OrderDetails from '@/components/orders/OrderDetails';
import OrderStatusActions from '@/components/orders/OrderStatusActions';
import { Button, DataState, Skeleton } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { formatOrderDateTime, type AdminOrderDetail as Order } from '@/lib/orders';

export default function AdminOrderDetail() {
  const { id = '' } = useParams();
  const load = useCallback(async (signal: AbortSignal) => {
    if (!/^[1-9]\d*$/.test(id)) {
      throw new Error('Order not found.');
    }
    const response = await api.get<{ data: Order }>(`/admin/orders/${id}`, { signal });
    return response.data;
  }, [id]);
  const order = useAsync(load);
  usePageTitle(`Order #${id}`);

  return (
    <section className="stack stack--lg">
      <div className="order-page__heading">
        <Link to="/admin/orders" className="order-back-link">← Marketplace orders</Link>
        <h1>Order #{id}</h1>
      </div>
      <DataState state={order} onRetry={order.reload} skeleton={<Skeleton height={320} />}>
        {(detail) => (
          <div className="panel stack order-page">
            <div className="row">
              <p className="order-page__date">Placed {formatOrderDateTime(detail.created_at)} by {detail.customer.name}</p>
              <Button size="sm" variant="ghost" onClick={order.reload}>Refresh status</Button>
            </div>
            <OrderDetails
              order={detail}
              showCustomerMessages={false}
              sellerActions={(portion) => (
                <OrderStatusActions
                  status={portion.status}
                  path={`/admin/seller-orders/${portion.id}/status`}
                  onUpdated={order.reload}
                />
              )}
            />
          </div>
        )}
      </DataState>
    </section>
  );
}
