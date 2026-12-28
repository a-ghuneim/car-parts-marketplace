import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import CustomerOnly from '@/components/orders/CustomerOnly';
import { Button, DataState, Skeleton, StatusBadge } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { formatOrderDate, paymentMethodLabel, type CustomerOrderPage, type CustomerOrderSummary } from '@/lib/orders';
import '@/components/orders/orders.css';

const ordersPerPage = 10;

export default function Orders() {
  usePageTitle('My orders');

  return (
    <section className="container page stack stack--lg">
      <h1>My orders</h1>
      <CustomerOnly
        guestMessage="Log in with your customer account to see the orders you placed."
        loginLabel="Log in to see your orders"
        otherRoleMessage="Order history is for customer accounts. Sellers find the orders they received in their dashboard."
      >
        <OrderHistory />
      </CustomerOnly>
    </section>
  );
}

function OrderHistory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(Number(searchParams.get('page') ?? '1') || 1, 1);

  const load = useCallback(
    (signal: AbortSignal) => api.get<CustomerOrderPage>('/orders', { signal, params: { page, limit: ordersPerPage } }),
    [page],
  );
  const orders = useAsync(load);

  function showPage(nextPage: number) {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage === 1) {
      nextParams.delete('page');
    } else {
      nextParams.set('page', String(nextPage));
    }
    setSearchParams(nextParams);
    window.scrollTo(0, 0);
  }

  const skeleton = (
    <div className="stack">
      <Skeleton height={140} />
      <Skeleton height={140} />
      <Skeleton height={140} />
    </div>
  );

  return (
    <DataState state={orders} onRetry={orders.reload} skeleton={skeleton}>
      {({ data, meta }) => {
        if (meta.total === 0) {
          return (
            <div className="panel stack customer-only">
              <p>You have not placed any orders yet. Orders you place appear here with each seller&apos;s status.</p>
              <div className="row"><Button as={Link} to="/shop">Browse parts</Button></div>
            </div>
          );
        }
        if (data.length === 0) {
          return (
            <div className="panel stack customer-only">
              <p>There are no orders on this page.</p>
              <div className="row"><Button variant="secondary" onClick={() => showPage(1)}>Go to your latest orders</Button></div>
            </div>
          );
        }
        return (
          <div className="stack">
            <ul className="order-list">
              {data.map((order) => <OrderCard key={order.id} order={order} />)}
            </ul>
            {meta.total_pages > 1 && (
              <nav className="order-pagination" aria-label="Order pages">
                <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => showPage(page - 1)}>Previous</Button>
                <span>Page {page} of {meta.total_pages}</span>
                <Button size="sm" variant="ghost" disabled={page >= meta.total_pages} onClick={() => showPage(page + 1)}>Next</Button>
              </nav>
            )}
          </div>
        );
      }}
    </DataState>
  );
}

function OrderCard({ order }: { order: CustomerOrderSummary }) {
  const hasCancelledParts = order.payable_amount !== order.total_amount;
  const itemCount = order.seller_orders.reduce((sum, sellerOrder) => sum + sellerOrder.item_count, 0);

  return (
    <li className="panel order-card">
      <div className="order-card__heading">
        <h2><Link to={`/orders/${order.id}`}>Order #{order.id}</Link></h2>
        <p className="order-card__date">
          Placed {formatOrderDate(order.created_at)} · {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </p>
      </div>
      <div className="order-card__amount">
        <strong>{money(Number(order.payable_amount))}</strong>
        <span>
          {hasCancelledParts ? `of ${money(Number(order.total_amount))} · ` : ''}
          {paymentMethodLabel(order.payment_method)}
        </span>
      </div>
      <ul className="order-card__sellers" aria-label={`Sellers in order ${order.id}`}>
        {order.seller_orders.map((sellerOrder) => (
          <li key={sellerOrder.id}>
            <span className="order-card__seller-name">
              {sellerOrder.seller.store_name}{' '}
              <small>· {money(Number(sellerOrder.subtotal))}</small>
            </span>
            <StatusBadge status={sellerOrder.status} />
          </li>
        ))}
      </ul>
    </li>
  );
}
