import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import CustomerOnly from '@/components/orders/CustomerOnly';
import OrderDetails from '@/components/orders/OrderDetails';
import { Button, Input, Textarea } from '@/components/ui';
import { useSession } from '@/context/Session';
import { useCart, type CartLine } from '@/context/useCart';
import { useCartReview } from '@/hooks/useCartReview';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { money } from '@/lib/format';
import type { CustomerOrderDetail } from '@/lib/orders';
import CheckoutConflictNotice, { readConflict, type CheckoutConflict, type PriceChange } from './checkout/CheckoutConflictNotice';
import OrderSummary from './checkout/OrderSummary';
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

export default function Checkout() {
  const [placedOrder, setPlacedOrder] = useState<CustomerOrderDetail | null>(null);
  usePageTitle(placedOrder ? `Order #${placedOrder.id} placed` : 'Checkout');

  if (placedOrder) {
    return <OrderConfirmation order={placedOrder} />;
  }
  return (
    <CheckoutPage>
      <CustomerOnly
        guestMessage="Log in with your customer account to place your order. Your cart stays saved and is added to your account."
        loginLabel="Log in to check out"
        otherRoleMessage="Only customer accounts can place orders. Log out and sign in as a customer to buy parts."
      >
        <CustomerCheckout onOrderPlaced={setPlacedOrder} />
      </CustomerOnly>
    </CheckoutPage>
  );
}

/** The checkout of a signed-in customer: CustomerOnly has already checked the account. */
function CustomerCheckout({ onOrderPlaced }: { onOrderPlaced: (order: CustomerOrderDetail) => void }) {
  const { state: session } = useSession();
  const cart = useCart();
  const user = session.data?.user;

  if (cart.lines.length === 0) {
    return (
      <div className="panel stack customer-only">
        <p>Your cart is empty.</p>
        <div className="row"><Button as={Link} to="/shop">Browse parts</Button></div>
      </div>
    );
  }
  return (
    <CheckoutForm
      lines={cart.lines}
      defaultName={user?.name ?? ''}
      defaultPhone={user?.phone ?? ''}
      onOrderPlaced={onOrderPlaced}
    />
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
  onOrderPlaced: (order: CustomerOrderDetail) => void;
}

function CheckoutForm({ lines, defaultName, defaultPhone, onOrderPlaced }: CheckoutFormProps) {
  const cart = useCart();
  const { review, refresh } = useCartReview(lines);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formMessage, setFormMessage] = useState<ReactNode>('');
  const [conflict, setConflict] = useState<CheckoutConflict | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // State updates are not immediate, so a fast double click could otherwise send two orders.
  const isSubmittingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const isReviewComplete = review.uncheckedCount === 0;
  const canPlaceOrder = isReviewComplete
    && review.attentionCount === 0
    && review.changedPriceLines.length === 0
    && review.itemCount > 0;

  function productName(productId: number) {
    const reviewedLine = review.reviewedLines.find((line) => line.product.id === productId);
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
      const { data: order } = await api.post<{ data: CustomerOrderDetail }>('/orders', { ...details, items });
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
      <>
        We could not confirm whether your order was placed. Your cart has been kept. To avoid ordering
        twice, <Link to="/orders">check your orders</Link> before you try again.
      </>,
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
      for (const { product } of review.changedPriceLines) {
        cart.acceptPrice(product.id, product.price);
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
          <CheckoutConflictNotice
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
            {review.changedPriceLines.length > 0 && 'Accept the new prices in the summary to place your order. '}
            {review.attentionCount > 0 ? <>Some items need changes. <Link to="/cart">Review your cart</Link>.</> : null}
          </p>
        )}
      </form>

      <OrderSummary review={review} onAcceptPrices={acceptCartPriceChanges} />
    </div>
  );
}

function OrderConfirmation({ order }: { order: CustomerOrderDetail }) {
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
          Pay <strong>{money(Number(order.payable_amount))}</strong> in cash on delivery. Each seller confirms and
          ships their part of the order separately.
        </p>

        <OrderDetails order={order} />

        <div className="row">
          <Button as={Link} to={`/orders/${order.id}`} variant="secondary">Track this order</Button>
          <Button as={Link} to="/shop">Continue shopping</Button>
        </div>
      </div>
    </section>
  );
}
