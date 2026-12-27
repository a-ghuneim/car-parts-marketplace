import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button, Skeleton } from '@/components/ui';
import { useSession } from '@/context/Session';
import { useCart, type CartLine } from '@/context/useCart';
import { useCartReview } from '@/hooks/useCartReview';
import { usePageTitle } from '@/hooks/usePageTitle';
import { centsToMoney, groupSubtotal, type ReviewedLine } from '@/lib/cartReview';
import { formatEnumLabel, money } from '@/lib/format';
import './cart.css';

export default function Cart() {
  usePageTitle('Shopping cart');
  const { state: session } = useSession();
  const cart = useCart();

  if (session.status === 'loading') {
    return (
      <CartPage>
        <Skeleton height={240} />
      </CartPage>
    );
  }
  if (!cart.available) {
    return (
      <CartPage>
        <div className="panel stack">
          <p>The cart is for shoppers. Sign in with a customer account, or log out to shop as a guest.</p>
        </div>
      </CartPage>
    );
  }
  if (cart.lines.length === 0) {
    return (
      <CartPage>
        <div className="panel stack cart-empty">
          {cart.error && <p className="form-message" role="alert">{cart.error}</p>}
          <p>Your cart is empty.</p>
          <div className="row"><Button as={Link} to="/shop">Browse parts</Button></div>
        </div>
      </CartPage>
    );
  }

  return (
    <CartPage>
      <CartContents lines={cart.lines} />
    </CartPage>
  );
}

function CartPage({ children }: { children: ReactNode }) {
  return (
    <section className="container page stack stack--lg">
      <h1>Shopping cart</h1>
      {children}
    </section>
  );
}

function CartContents({ lines }: { lines: CartLine[] }) {
  const cart = useCart();
  const [message, setMessage] = useState('');
  const { review, refresh } = useCartReview(lines);
  const { groups, unavailableLines, failedLines, uncheckedCount, totalCents, itemCount, attentionCount, priceChangeCount } = review;
  const canCheckOut = uncheckedCount === 0 && attentionCount === 0 && priceChangeCount === 0 && itemCount > 0;

  function runCartChange(change: () => void) {
    try {
      change();
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The cart could not be updated.');
    }
  }

  function handleClear() {
    if (window.confirm('Remove every item from your cart?')) {
      runCartChange(cart.clear);
    }
  }

  return (
    <div className="cart-layout">
      <div className="stack stack--lg">
        {message && <p className="form-message" role="alert">{message}</p>}
        {cart.error && <p className="form-message" role="alert">{cart.error}</p>}

        {groups.map((group) => (
          <section key={group.seller.id} className="panel cart-group" aria-labelledby={`seller-${group.seller.id}`}>
            <header className="cart-group__header">
              <h2 id={`seller-${group.seller.id}`}>{group.seller.store_name}</h2>
              <p>{group.seller.location}</p>
            </header>
            <ul className="cart-lines">
              {group.lines.map((reviewedLine) => (
                <CartItem
                  key={reviewedLine.line.product_id}
                  reviewedLine={reviewedLine}
                  onQuantityChange={(quantity) => runCartChange(
                    () => cart.update(reviewedLine.product.id, quantity, reviewedLine.product.stock),
                  )}
                  onAcceptPrice={() => runCartChange(
                    () => cart.acceptPrice(reviewedLine.product.id, reviewedLine.product.price),
                  )}
                  onRemove={() => runCartChange(() => cart.remove(reviewedLine.product.id))}
                />
              ))}
            </ul>
            <p className="cart-group__subtotal">
              Estimated subtotal from this seller <strong>{groupSubtotal(group)}</strong>
            </p>
          </section>
        ))}

        {unavailableLines.length > 0 && (
          <ProblemLines
            title="No longer available"
            description="These listings were removed or can no longer be sold. They are not included in your total."
            lines={unavailableLines}
            onRemove={(productId) => runCartChange(() => cart.remove(productId))}
          />
        )}
        {failedLines.length > 0 && (
          <ProblemLines
            title="Could not check these items"
            description="We could not load their current price and stock. Check again, or remove them."
            lines={failedLines}
            onRemove={(productId) => runCartChange(() => cart.remove(productId))}
          />
        )}
        {uncheckedCount > 0 && (
          <div className="stack" role="status" aria-label="Checking current prices and stock">
            {Array.from({ length: uncheckedCount }, (_, index) => <Skeleton key={index} height={112} />)}
          </div>
        )}
      </div>

      <aside className="panel cart-summary stack" aria-labelledby="cart-summary-title">
        <h2 id="cart-summary-title">Order summary</h2>
        <dl className="cart-summary__rows">
          {groups.map((group) => (
            <div key={group.seller.id}>
              <dt>{group.seller.store_name}</dt>
              <dd>{groupSubtotal(group)}</dd>
            </div>
          ))}
          <div className="cart-summary__count">
            <dt>Items included</dt>
            <dd>{itemCount}</dd>
          </div>
          <div className="cart-summary__total">
            <dt>Estimated total</dt>
            <dd>{centsToMoney(totalCents)}</dd>
          </div>
        </dl>
        <p className="cart-summary__note">
          This is an estimate based on current listing prices. The seller&apos;s price and stock are checked again
          when you place your order, and the order total confirmed at checkout is the amount you pay.
        </p>
        {attentionCount > 0 && (
          <p className="cart-notice cart-notice--problem" role="status">
            {attentionCount} {attentionCount === 1 ? 'item needs' : 'items need'} your attention and
            {attentionCount === 1 ? ' is' : ' are'} not included in the estimate.
          </p>
        )}
        {priceChangeCount > 0 && (
          <p className="cart-notice" role="status">
            {priceChangeCount === 1 ? 'A price has' : `${priceChangeCount} prices have`} changed since you added
            {priceChangeCount === 1 ? ' that item' : ' those items'}. The estimate uses the current prices.
          </p>
        )}
        {canCheckOut ? (
          <Button as={Link} to="/checkout">Proceed to checkout</Button>
        ) : (
          <Button disabled>Proceed to checkout</Button>
        )}
        {!canCheckOut && uncheckedCount === 0 && (
          <p className="cart-summary__note">Fix the items marked above and accept any new prices to check out.</p>
        )}
        <Button variant="secondary" onClick={refresh}>Check prices and stock again</Button>
        <Button variant="ghost" onClick={handleClear}>Remove all items</Button>
      </aside>
    </div>
  );
}

interface CartItemProps {
  reviewedLine: ReviewedLine;
  onQuantityChange: (quantity: number) => void;
  onAcceptPrice: () => void;
  onRemove: () => void;
}

function CartItem({ reviewedLine, onQuantityChange, onAcceptPrice, onRemove }: CartItemProps) {
  const { line, product, problem, previousPrice, lineCents } = reviewedLine;
  const apiOrigin = new URL(import.meta.env.VITE_API_URL ?? '/api', window.location.origin).origin;
  const isOverStock = product.stock > 0 && line.quantity > product.stock;

  return (
    <li className="cart-item">
      <img className="cart-item__image" src={new URL(product.image_url, apiOrigin).href} alt="" width={88} height={88} />
      <div className="cart-item__details stack">
        <div>
          <Link className="cart-item__name" to={`/products/${product.id}`}>{product.name}</Link>
          <p className="cart-item__meta">
            {formatEnumLabel(product.condition)}
            {product.part_number && ` · OEM ${product.part_number}`}
            {` · ${money(Number(product.price))} each`}
          </p>
        </div>

        {problem && (
          <div className="cart-notice cart-notice--problem">
            <p>{problem}</p>
            {isOverStock && (
              <Button size="sm" variant="secondary" onClick={() => onQuantityChange(product.stock)}>
                Change quantity to {product.stock}
              </Button>
            )}
          </div>
        )}
        {previousPrice && (
          <div className="cart-notice">
            <p>
              Price changed from {money(Number(previousPrice))} to {money(Number(product.price))} since you added it.
            </p>
            <Button size="sm" variant="secondary" onClick={onAcceptPrice}>OK, use the new price</Button>
          </div>
        )}

        <div className="cart-item__actions">
          {product.stock > 0 && (
            <QuantityControl
              productName={product.name}
              quantity={line.quantity}
              stock={product.stock}
              onChange={onQuantityChange}
            />
          )}
          <Button size="sm" variant="ghost" onClick={onRemove}>Remove</Button>
        </div>
      </div>
      <p className="cart-item__total">
        {problem ? <span className="cart-item__excluded">Not included</span> : centsToMoney(lineCents)}
      </p>
    </li>
  );
}

interface QuantityControlProps {
  productName: string;
  quantity: number;
  stock: number;
  onChange: (quantity: number) => void;
}

function QuantityControl({ productName, quantity, stock, onChange }: QuantityControlProps) {
  // The typed text, and the cart quantity it was typed against. When the quantity changes elsewhere
  // (the buttons, or another tab), the box shows the new quantity instead of the old text.
  const [draft, setDraft] = useState({ quantity, text: String(quantity) });
  const text = draft.quantity === quantity ? draft.text : String(quantity);
  const typedQuantity = Number(text);
  const isTypedQuantityValid = Number.isInteger(typedQuantity) && typedQuantity >= 1 && typedQuantity <= stock;

  function handleType(nextText: string) {
    const nextQuantity = Number(nextText);
    const isValid = nextText !== '' && Number.isInteger(nextQuantity) && nextQuantity >= 1 && nextQuantity <= stock;
    if (isValid && nextQuantity !== quantity) {
      onChange(nextQuantity);
      setDraft({ quantity: nextQuantity, text: nextText });
      return;
    }
    setDraft({ quantity, text: nextText });
  }

  return (
    <div className="quantity">
      <div className="quantity__controls">
        <button
          type="button"
          className="quantity__step"
          aria-label={`Decrease quantity of ${productName}`}
          disabled={quantity <= 1}
          onClick={() => onChange(Math.min(quantity - 1, stock))}
        >
          −
        </button>
        <input
          className="quantity__input"
          type="number"
          inputMode="numeric"
          min={1}
          max={stock}
          step={1}
          aria-label={`Quantity of ${productName}`}
          aria-invalid={!isTypedQuantityValid}
          value={text}
          onChange={(event) => handleType(event.target.value)}
          onBlur={() => setDraft({ quantity, text: String(quantity) })}
        />
        <button
          type="button"
          className="quantity__step"
          aria-label={`Increase quantity of ${productName}`}
          disabled={quantity >= stock}
          onClick={() => onChange(quantity + 1)}
        >
          +
        </button>
      </div>
      {!isTypedQuantityValid && <p className="quantity__hint" role="alert">Enter a number from 1 to {stock}.</p>}
    </div>
  );
}

interface ProblemLinesProps {
  title: string;
  description: string;
  lines: CartLine[];
  onRemove: (productId: number) => void;
}

function ProblemLines({ title, description, lines, onRemove }: ProblemLinesProps) {
  return (
    <section className="panel cart-group cart-group--problem stack">
      <header className="cart-group__header">
        <h2>{title}</h2>
        <p>{description}</p>
      </header>
      <ul className="cart-lines">
        {lines.map((line) => (
          <li key={line.product_id} className="cart-item cart-item--simple">
            <div className="cart-item__details">
              <p className="cart-item__name">Listing #{line.product_id}</p>
              <p className="cart-item__meta">Quantity {line.quantity}</p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => onRemove(line.product_id)}>Remove</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
