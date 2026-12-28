import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { money } from '@/lib/format';

export interface PriceChange {
  product_id: number;
  quantity: number;
  expected_unit_price: string | null;
  current_unit_price: string;
}

/** What the last 409 from POST /orders asked the customer to review */
export type CheckoutConflict =
  | { kind: 'price'; items: PriceChange[]; totalAmount: string }
  | { kind: 'stock'; items: { product_id: number; requested_quantity: number; available_stock: number }[] }
  | { kind: 'unavailable'; items: { product_id: number; reason: string }[] };

/** Reads a 409 from POST /orders into something the page can show, or null for any other error. */
export function readConflict(error: unknown): CheckoutConflict | null {
  if (!(error instanceof ApiError) || error.status !== 409) {
    return null;
  }
  const details = error.details as { items?: unknown[]; total_amount?: string } | undefined;
  if (!details || !Array.isArray(details.items)) {
    return null;
  }
  if (error.code === 'PRICE_CHANGED') {
    return { kind: 'price', items: details.items as PriceChange[], totalAmount: details.total_amount ?? '' };
  }
  if (error.code === 'INSUFFICIENT_STOCK') {
    return { kind: 'stock', items: details.items as { product_id: number; requested_quantity: number; available_stock: number }[] };
  }
  if (error.code === 'PRODUCT_UNAVAILABLE') {
    return { kind: 'unavailable', items: details.items as { product_id: number; reason: string }[] };
  }
  return null;
}

interface ConflictNoticeProps {
  conflict: CheckoutConflict;
  productName: (productId: number) => string;
  isSubmitting: boolean;
  onConfirmPrices: (changes: PriceChange[]) => void;
}

export default function CheckoutConflictNotice({ conflict, productName, isSubmitting, onConfirmPrices }: ConflictNoticeProps) {
  if (conflict.kind === 'price') {
    const changedItems = conflict.items.filter((item) => item.expected_unit_price !== item.current_unit_price);
    return (
      <div className="checkout-conflict" role="alert">
        <h3>Prices changed</h3>
        <p>Your order was not placed. These prices changed since you opened checkout:</p>
        <ul>
          {changedItems.map((item) => (
            <li key={item.product_id}>
              {productName(item.product_id)}: {item.expected_unit_price ? money(Number(item.expected_unit_price)) : 'price not shown'} → <strong>{money(Number(item.current_unit_price))}</strong>
            </li>
          ))}
        </ul>
        <p>New total: <strong>{money(Number(conflict.totalAmount))}</strong></p>
        <Button loading={isSubmitting} onClick={() => onConfirmPrices(conflict.items)}>
          Confirm new prices and place order
        </Button>
      </div>
    );
  }

  if (conflict.kind === 'stock') {
    return (
      <div className="checkout-conflict checkout-conflict--problem" role="alert">
        <h3>Not enough stock</h3>
        <p>Your order was not placed. Someone may have bought these parts a moment ago:</p>
        <ul>
          {conflict.items.map((item) => (
            <li key={item.product_id}>
              {productName(item.product_id)}: you asked for {item.requested_quantity}, {item.available_stock} available
            </li>
          ))}
        </ul>
        <p><Link to="/cart">Change the quantities in your cart</Link>, then come back to check out.</p>
      </div>
    );
  }

  return (
    <div className="checkout-conflict checkout-conflict--problem" role="alert">
      <h3>Some items are no longer available</h3>
      <p>Your order was not placed. These listings can no longer be bought:</p>
      <ul>
        {conflict.items.map((item) => <li key={item.product_id}>{productName(item.product_id)}</li>)}
      </ul>
      <p><Link to="/cart">Remove them from your cart</Link>, then come back to check out.</p>
    </div>
  );
}
