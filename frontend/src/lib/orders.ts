/** A seller's part of an order moves through these statuses on its own. */
export const sellerOrderStatuses = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;
export type SellerOrderStatus = typeof sellerOrderStatuses[number];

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

export interface SellerOrderPortion {
  id: number;
  seller: { id: number; store_name: string };
  subtotal: string;
  status: SellerOrderStatus;
  items: OrderItem[];
}

export interface SellerOrderDetail {
  id: number;
  order_id: number;
  status: SellerOrderStatus;
  subtotal: string;
  payment_method: string;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  notes: string | null;
  created_at: string;
  items: OrderItem[];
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
  seller_orders: SellerOrderPortion[];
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

export interface AdminOrderSummary extends CustomerOrderSummary {
  customer: { id: number; name: string };
}

export interface AdminOrderDetail extends CustomerOrderDetail {
  customer: AdminOrderSummary['customer'];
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
