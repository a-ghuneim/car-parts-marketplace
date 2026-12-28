import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, Skeleton, Textarea } from '@/components/ui';
import { useSession } from '@/context/Session';
import { useCart, type CartLine } from '@/context/useCart';
import { useCartReview } from '@/hooks/useCartReview';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { centsToMoney, type CartReview } from '@/lib/cartReview';
import { money } from '@/lib/format';
import './checkout.css';

interface DeliveryDetails {
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  notes: string | null;
}

interface OrderItemRequest {
  product_id: number;
  quantity: number;
  expected_unit_price: string;
}

/** CustomerOrderDetail returned by POST /orders with 201 */
interface PlacedOrder {
  id: number;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  notes: string | null;
  payment_method: string;
  total_amount: string;
  seller_orders: {
    id: number;
    seller: { id: number; store_name: string };
    subtotal: string;
    status: string;
    items: { id: number; product_id: number; product_name: string; quantity: number; unit_price: string; line_total: string }[];
  }[];
}

interface PriceChange {
  product_id: number;
  quantity: number;
  expected_unit_price: string | null;
  current_unit_price: string;
}

/** What the last 409 from POST /orders asked the customer to review */
type CheckoutConflict =
  | { kind: 'price'; items: PriceChange[]; totalAmount: string }
  | { kind: 'stock'; items: { product_id: number; requested_quantity: number; available_stock: number }[] }
  | { kind: 'unavailable'; items: { product_id: number; reason: string }[] };

const fieldLimits = { recipient_name: 100, recipient_phone: 20, shipping_address: 2000, notes: 2000 };

function readDeliveryDetails(formData: FormData): DeliveryDetails {
  const notes = String(formData.get('notes') ?? '').trim();
  return {
    recipient_name: String(formData.get('recipient_name') ?? '').trim(),
    recipient_phone: String(formData.get('recipient_phone') ?? '').trim(),
    shipping_address: String(formData.get('shipping_address') ?? '').trim(),
    notes: notes || null,
  };
}

function validateDeliveryDetails(details: DeliveryDetails) {
  const errors: Record<string, string> = {};
  if (!details.recipient_name) {
    errors.recipient_name = 'Enter the name of the person receiving the order.';
  } else if (details.recipient_name.length > fieldLimits.recipient_name) {
    errors.recipient_name = `Use at most ${fieldLimits.recipient_name} characters.`;
  }
  if (!details.recipient_phone) {
    errors.recipient_phone = 'Enter a phone number the courier can call.';
  } else if (details.recipient_phone.length > fieldLimits.recipient_phone) {
    errors.recipient_phone = `Use at most ${fieldLimits.recipient_phone} characters.`;
  } else if (!/^[+\d][\d\s()-]*$/.test(details.recipient_phone)) {
    errors.recipient_phone = 'Use digits, spaces, brackets, dashes and an optional leading +.';
  }
  if (!details.shipping_address) {
    errors.shipping_address = 'Enter the delivery address.';
  } else if (details.shipping_address.length > fieldLimits.shipping_address) {
    errors.shipping_address = `Use at most ${fieldLimits.shipping_address} characters.`;
  }
  if (details.notes && details.notes.length > fieldLimits.notes) {
    errors.notes = `Use at most ${fieldLimits.notes} characters.`;
  }
  return errors;
}

/** Reads a 409 from POST /orders into something the page can show, or null for any other error. */
function readConflict(error: unknown): CheckoutConflict | null {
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

export default function Checkout() {
  const { state: session } = useSession();
  const cart = useCart();
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  usePageTitle(placedOrder ? `Order #${placedOrder.id} placed` : 'Checkout');
  const user = session.data?.user;

  if (placedOrder) {
    return <OrderConfirmation order={placedOrder} />;
  }
  if (session.status === 'loading') {
    return <CheckoutPage><Skeleton height={320} /></CheckoutPage>;
  }
  if (!user) {
    return (
      <CheckoutPage>
        <div className="panel stack checkout-message">
          <p>Log in with your customer account to place your order. Your cart stays saved and is added to your account.</p>
          <div className="row">
            <Button as={Link} to="/login" state={{ from: '/checkout' }}>Log in to check out</Button>
            <Button as={Link} to="/register" variant="secondary">Create an account</Button>
          </div>
        </div>
      </CheckoutPage>
    );
  }
  if (user.role !== 'CUSTOMER') {
    return (
      <CheckoutPage>
        <div className="panel checkout-message">
          <p>Only customer accounts can place orders. Log out and sign in as a customer to buy parts.</p>
        </div>
      </CheckoutPage>
    );
  }
  if (cart.lines.length === 0) {
    return (
      <CheckoutPage>
        <div className="panel stack checkout-message">
          <p>Your cart is empty.</p>
          <div className="row"><Button as={Link} to="/shop">Browse parts</Button></div>
        </div>
      </CheckoutPage>
    );
  }

  return (
    <CheckoutPage>
      <CheckoutForm
        lines={cart.lines}
        defaultName={user.name}
        defaultPhone={user.phone ?? ''}
        onOrderPlaced={setPlacedOrder}
      />
    </CheckoutPage>
  );
}

function CheckoutPage({ children }: { children: ReactNode }) {
  return (
    <section className="container page stack stack--lg">
      <h1>Checkout</h1>
      {children}
    </section>
  );
}

interface CheckoutFormProps {
  lines: CartLine[];
  defaultName: string;
  defaultPhone: string;
  onOrderPlaced: (order: PlacedOrder) => void;
}

function CheckoutForm({ lines, defaultName, defaultPhone, onOrderPlaced }: CheckoutFormProps) {
  const cart = useCart();
  const { review, refresh } = useCartReview(lines);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formMessage, setFormMessage] = useState('');
  const [conflict, setConflict] = useState<CheckoutConflict | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // State updates are not immediate, so a fast double click could otherwise send two orders.
  const isSubmittingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const isReviewComplete = review.uncheckedCount === 0;
  const canPlaceOrder = isReviewComplete
    && review.attentionCount === 0
    && review.priceChangeCount === 0
    && review.itemCount > 0;

  function productName(productId: number) {
    const reviewedLine = review.groups.flatMap((group) => group.lines).find((line) => line.product.id === productId);
    return reviewedLine?.product.name ?? `Listing #${productId}`;
  }

  async function submitOrder(items: OrderItemRequest[]) {
    if (isSubmittingRef.current || !formRef.current) {
      return;
    }
    const details = readDeliveryDetails(new FormData(formRef.current));
    const errors = validateDeliveryDetails(details);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormMessage('Check the delivery details below.');
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setFormMessage('');
    setConflict(null);
    try {
      const { data: order } = await api.post<{ data: PlacedOrder }>('/orders', { ...details, items });
      // The server confirmed the order, so the cart can be emptied now and not before.
      onOrderPlaced(order);
      try {
        cart.clear();
      } catch {
        // The order exists even if browser storage fails; the confirmation still shows.
      }
    } catch (error) {
      handleOrderError(error);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  function handleOrderError(error: unknown) {
    const orderConflict = readConflict(error);
    if (orderConflict) {
      setConflict(orderConflict);
      // Load the current prices and stock so the summary matches what the server reported.
      refresh();
      return;
    }
    if (error instanceof ApiError && error.status === 400) {
      setFieldErrors(error.fields);
      setFormMessage(error.fields.items ? `Your cart could not be ordered: ${error.fields.items}` : 'Check the delivery details below.');
      return;
    }
    if (error instanceof ApiError && error.status === 401) {
      setFormMessage('Your session has ended. Log in again to place your order. Your cart has been kept.');
      return;
    }
    if (error instanceof ApiError && error.status === 403) {
      setFormMessage(error.message);
      return;
    }
    // A lost connection or server error leaves it unclear whether the order was saved, so do not retry for the customer.
    setFormMessage(
      'We could not confirm whether your order was placed. Your cart has been kept. '
      + 'To avoid ordering twice, check your order history before you try again.',
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canPlaceOrder) {
      return;
    }
    const items = review.includedLines.map((reviewedLine) => ({
      product_id: reviewedLine.product.id,
      quantity: reviewedLine.line.quantity,
      // The price shown on this page, so the server can tell the customer if it has changed since.
      expected_unit_price: reviewedLine.product.price,
    }));
    void submitOrder(items);
  }

  function confirmNewPrices(changes: PriceChange[]) {
    try {
      for (const change of changes) {
        cart.acceptPrice(change.product_id, change.current_unit_price);
      }
    } catch {
      setFormMessage('The new prices could not be saved in your cart. Try again.');
      return;
    }
    // The customer accepted these exact prices, so send them as the expected prices.
    void submitOrder(changes.map((change) => ({
      product_id: change.product_id,
      quantity: change.quantity,
      expected_unit_price: change.current_unit_price,
    })));
  }

  function acceptCartPriceChanges() {
    try {
      for (const reviewedLine of review.groups.flatMap((group) => group.lines)) {
        if (reviewedLine.previousPrice) {
          cart.acceptPrice(reviewedLine.product.id, reviewedLine.product.price);
        }
      }
    } catch {
      setFormMessage('The new prices could not be saved in your cart. Try again.');
    }
  }

  return (
    <div className="checkout-layout">
      <form ref={formRef} className="panel stack checkout-form" onSubmit={handleSubmit} noValidate>
        <h2>Delivery details</h2>
        <Input
          label="Recipient name"
          name="recipient_name"
          autoComplete="name"
          defaultValue={defaultName}
          maxLength={fieldLimits.recipient_name}
          error={fieldErrors.recipient_name}
          required
        />
        <Input
          label="Phone number"
          name="recipient_phone"
          type="tel"
          autoComplete="tel"
          defaultValue={defaultPhone}
          maxLength={fieldLimits.recipient_phone}
          hint="The courier calls this number before delivery."
          error={fieldErrors.recipient_phone}
          required
        />
        <Textarea
          label="Delivery address"
          name="shipping_address"
          autoComplete="street-address"
          maxLength={fieldLimits.shipping_address}
          hint="City, street, building and floor."
          error={fieldErrors.shipping_address}
          required
        />
        <Textarea
          label="Notes for the sellers (optional)"
          name="notes"
          maxLength={fieldLimits.notes}
          error={fieldErrors.notes}
        />

        <div className="checkout-payment">
          <h3>Payment</h3>
          <p>Cash on delivery. You pay each seller&apos;s part of the order in cash when it arrives.</p>
        </div>

        {conflict && (
          <ConflictNotice
            conflict={conflict}
            productName={productName}
            isSubmitting={isSubmitting}
            onConfirmPrices={confirmNewPrices}
          />
        )}
        {formMessage && <p className="form-message" role="alert">{formMessage}</p>}

        <Button type="submit" size="lg" loading={isSubmitting} disabled={!canPlaceOrder || isSubmitting}>
          Place order
        </Button>
        {!canPlaceOrder && isReviewComplete && (
          <p className="checkout-hint">
            {review.priceChangeCount > 0 ? 'Accept the new prices in the summary to place your order. ' : ''}
            {review.attentionCount > 0 ? <>Some items need changes. <Link to="/cart">Review your cart</Link>.</> : null}
          </p>
        )}
      </form>

      <OrderSummary review={review} onAcceptPrices={acceptCartPriceChanges} />
    </div>
  );
}

interface ConflictNoticeProps {
  conflict: CheckoutConflict;
  productName: (productId: number) => string;
  isSubmitting: boolean;
  onConfirmPrices: (changes: PriceChange[]) => void;
}

function ConflictNotice({ conflict, productName, isSubmitting, onConfirmPrices }: ConflictNoticeProps) {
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

function OrderSummary({ review, onAcceptPrices }: { review: CartReview; onAcceptPrices: () => void }) {
  return (
    <aside className="panel checkout-summary stack" aria-labelledby="checkout-summary-title">
      <h2 id="checkout-summary-title">Your order</h2>
      {review.uncheckedCount > 0 && (
        <div role="status" aria-label="Checking current prices and stock" className="stack">
          <Skeleton height={64} />
          <Skeleton height={64} />
        </div>
      )}

      {review.groups.map((group) => (
        <section key={group.seller.id} className="checkout-seller">
          <h3>{group.seller.store_name}</h3>
          <ul>
            {group.lines.map((reviewedLine) => (
              <li key={reviewedLine.product.id} className={reviewedLine.problem ? 'has-problem' : undefined}>
                <span className="checkout-seller__name">
                  {reviewedLine.line.quantity} × {reviewedLine.product.name}
                  {reviewedLine.problem && <small>{reviewedLine.problem}</small>}
                  {reviewedLine.previousPrice && (
                    <small>Was {money(Number(reviewedLine.previousPrice))}, now {money(Number(reviewedLine.product.price))}</small>
                  )}
                </span>
                <span>{reviewedLine.problem ? '—' : centsToMoney(reviewedLine.lineCents)}</span>
              </li>
            ))}
          </ul>
          <p className="checkout-seller__subtotal">
            Subtotal <strong>{centsToMoney(group.subtotalCents)}</strong>
          </p>
        </section>
      ))}

      {review.unavailableLines.length + review.failedLines.length > 0 && (
        <p className="checkout-notice checkout-notice--problem">
          {review.unavailableLines.length + review.failedLines.length} item(s) could not be checked or are no longer
          available. <Link to="/cart">Review your cart</Link>.
        </p>
      )}
      {review.priceChangeCount > 0 && (
        <div className="checkout-notice">
          <p>Some prices changed since you added these parts.</p>
          <Button size="sm" variant="secondary" onClick={onAcceptPrices}>Accept the new prices</Button>
        </div>
      )}

      <dl className="checkout-total">
        <div>
          <dt>Estimated total ({review.itemCount} {review.itemCount === 1 ? 'item' : 'items'})</dt>
          <dd>{centsToMoney(review.totalCents)}</dd>
        </div>
      </dl>
      <p className="checkout-hint">
        The server checks prices and stock again when you place the order. The total on your confirmation is the amount you pay.
      </p>
    </aside>
  );
}

function OrderConfirmation({ order }: { order: PlacedOrder }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move to the top and focus the heading so the confirmation is the first thing seen and announced.
  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus();
  }, []);

  return (
    <section className="container page stack stack--lg">
      <div className="panel stack checkout-confirmation">
        <p className="checkout-confirmation__eyebrow">Order #{order.id}</p>
        <h1 ref={headingRef} tabIndex={-1}>Thank you, your order is placed</h1>
        <p>
          Pay <strong>{money(Number(order.total_amount))}</strong> in cash on delivery. Each seller confirms and
          ships their part of the order separately.
        </p>

        {order.seller_orders.map((sellerOrder) => (
          <section key={sellerOrder.id} className="checkout-seller">
            <h2>{sellerOrder.seller.store_name} <span className="checkout-status">{sellerOrder.status.toLowerCase()}</span></h2>
            <ul>
              {sellerOrder.items.map((item) => (
                <li key={item.id}>
                  <span className="checkout-seller__name">{item.quantity} × {item.product_name}</span>
                  <span>{money(Number(item.line_total))}</span>
                </li>
              ))}
            </ul>
            <p className="checkout-seller__subtotal">Subtotal <strong>{money(Number(sellerOrder.subtotal))}</strong></p>
          </section>
        ))}

        <dl className="checkout-total">
          <div>
            <dt>Order total</dt>
            <dd>{money(Number(order.total_amount))}</dd>
          </div>
        </dl>

        <div className="checkout-confirmation__delivery">
          <h2>Delivery to</h2>
          <p>{order.recipient_name} · {order.recipient_phone}</p>
          <p>{order.shipping_address}</p>
          {order.notes && <p>Notes: {order.notes}</p>}
        </div>

        <div className="row"><Button as={Link} to="/shop">Continue shopping</Button></div>
      </div>
    </section>
  );
}
