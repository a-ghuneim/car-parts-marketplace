/** A seller's part of an order moves through these statuses on its own. */
export type SellerOrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

/** One product line as it was when the order was placed. */
export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  product_condition: string;
  quantity: number;
  unit_price: string;
  line_total: string;
}

/** CustomerOrderDetail from POST /orders and GET /orders/:id */
export interface CustomerOrderDetail {
  id: number;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  notes: string | null;
  payment_method: string;
  total_amount: string;
  payable_amount: string;
  created_at: string;
  seller_orders: {
    id: number;
    seller: { id: number; store_name: string };
    subtotal: string;
    status: SellerOrderStatus;
    items: OrderItem[];
  }[];
}

/** CustomerOrderSummary from GET /orders */
export interface CustomerOrderSummary {
  id: number;
  created_at: string;
  total_amount: string;
  payable_amount: string;
  payment_method: string;
  seller_orders: {
    id: number;
    seller: { id: number; store_name: string };
    subtotal: string;
    status: SellerOrderStatus;
    item_count: number;
  }[];
}

export interface CustomerOrderPage {
  data: CustomerOrderSummary[];
  meta: { page: number; limit: number; total: number; total_pages: number };
}

const paymentMethodLabels: Record<string, string> = { COD: 'Cash on delivery' };

export function paymentMethodLabel(paymentMethod: string) {
  return paymentMethodLabels[paymentMethod] ?? paymentMethod;
}

/** 16 Dec 2026, in the customer's own time zone */
export function formatOrderDate(isoDate: string) {
  return new Date(isoDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** 16 Dec 2026, 12:00 */
export function formatOrderDateTime(isoDate: string) {
  return new Date(isoDate).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
