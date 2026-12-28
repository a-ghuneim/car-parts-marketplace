import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import OrderItems from '@/components/orders/OrderItems';
import OrderStatusActions from '@/components/orders/OrderStatusActions';
import { Button, DataState, Skeleton, StatusBadge } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { formatOrderDateTime, paymentMethodLabel, type SellerOrderDetail as Order } from '@/lib/orders';

export default function SellerOrderDetail() {
  const { id = '' } = useParams();
  const path = `/seller/orders/${id}`;
  const load = useCallback(async (signal: AbortSignal) => {
    if (!/^[1-9]\d*$/.test(id)) {
      throw new Error('Seller order not found.');
    }
    const response = await api.get<{ data: Order }>(path, { signal });
    return response.data;
  }, [id, path]);
  const order = useAsync(load);
  usePageTitle(order.data ? `Order #${order.data.order_id}` : 'Received order');

  return (
    <section className="stack stack--lg">
      <Link to="/dashboard/orders" className="order-back-link">← Received orders</Link>
      <DataState state={order} onRetry={order.reload} skeleton={<Skeleton height={320} />}>
        {(detail) => (
          <div className="panel stack order-page">
            <div className="order-seller__header">
              <h1>Order #{detail.order_id}</h1>
              <StatusBadge status={detail.status} />
            </div>
            <div className="row">
              <p className="order-page__date">Placed {formatOrderDateTime(detail.created_at)}</p>
              <Button size="sm" variant="ghost" onClick={order.reload}>Refresh status</Button>
            </div>
            <OrderItems items={detail.items} />
            <p className="order-seller__subtotal">
              Subtotal
              <strong className={detail.status === 'CANCELLED' ? 'is-cancelled' : undefined}>{money(Number(detail.subtotal))}</strong>
            </p>
            <OrderStatusActions status={detail.status} path={`${path}/status`} onUpdated={order.reload} />
            <div className="order-facts">
              <section>
                <h2>Payment</h2>
                <p>{paymentMethodLabel(detail.payment_method)}</p>
              </section>
              <section>
                <h2>Delivery to</h2>
                <p>{detail.recipient_name} · {detail.recipient_phone}</p>
                <p className="order-facts__address">{detail.shipping_address}</p>
                {detail.notes && <p>Notes: {detail.notes}</p>}
              </section>
            </div>
          </div>
        )}
      </DataState>
    </section>
  );
}
