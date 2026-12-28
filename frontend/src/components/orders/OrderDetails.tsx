import type { ReactNode } from 'react';
import { StatusBadge } from '@/components/ui';
import { money } from '@/lib/format';
import { paymentMethodLabel, type CustomerOrderDetail, type SellerOrderPortion, type SellerOrderStatus } from '@/lib/orders';
import OrderItems from './OrderItems';
import './orders.css';

const statusExplanations: Record<SellerOrderStatus, string> = {
  PENDING: 'Waiting for the seller to confirm.',
  CONFIRMED: 'The seller confirmed and is preparing these parts.',
  SHIPPED: 'On the way to you.',
  DELIVERED: 'Delivered.',
  CANCELLED: 'Cancelled. You do not pay for these parts.',
};

interface OrderDetailsProps {
  order: CustomerOrderDetail;
  showCustomerMessages?: boolean;
  sellerActions?: (sellerOrder: SellerOrderPortion) => ReactNode;
}

export default function OrderDetails({ order, showCustomerMessages = true, sellerActions }: OrderDetailsProps) {
  const hasCancelledParts = order.payable_amount !== order.total_amount;

  return (
    <div className="order-details">
      {order.seller_orders.map((sellerOrder) => (
        <section key={sellerOrder.id} className="order-seller" aria-labelledby={`seller-order-${sellerOrder.id}`}>
          <div className="order-seller__header">
            <h2 id={`seller-order-${sellerOrder.id}`}>{sellerOrder.seller.store_name}</h2>
            <StatusBadge status={sellerOrder.status} />
          </div>
          {showCustomerMessages && <p className="order-seller__status">{statusExplanations[sellerOrder.status] ?? ''}</p>}
          <OrderItems items={sellerOrder.items} />
          <p className="order-seller__subtotal">
            Subtotal
            <strong className={sellerOrder.status === 'CANCELLED' ? 'is-cancelled' : undefined}>
              {money(Number(sellerOrder.subtotal))}
            </strong>
          </p>
          {sellerActions?.(sellerOrder)}
        </section>
      ))}

      <dl className="order-totals">
        <div>
          <dt>Order total</dt>
          <dd>{money(Number(order.total_amount))}</dd>
        </div>
        {hasCancelledParts && (
          <div className="order-totals__payable">
            <dt>To pay on delivery</dt>
            <dd>{money(Number(order.payable_amount))}</dd>
          </div>
        )}
      </dl>
      {hasCancelledParts && showCustomerMessages && (
        <p className="order-details__note">Cancelled parts are not charged, so you pay less than the original total.</p>
      )}

      <div className="order-facts">
        <section>
          <h2>Payment</h2>
          <p>
            {paymentMethodLabel(order.payment_method)}
            {showCustomerMessages && '. You pay each seller’s part in cash when it arrives.'}
          </p>
        </section>
        <section>
          <h2>Delivery to</h2>
          <p>{order.recipient_name} · {order.recipient_phone}</p>
          <p className="order-facts__address">{order.shipping_address}</p>
          {order.notes && <p>Notes: {order.notes}</p>}
        </section>
      </div>
    </div>
  );
}
