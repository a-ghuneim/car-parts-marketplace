import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button, Skeleton } from '@/components/ui';
import { useSession } from '@/context/Session';
import { useCart, type CartLine } from '@/context/useCart';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { formatEnumLabel, money } from '@/lib/format';
import './cart.css';

interface CartProduct {
  id: number;
  name: string;
  part_number: string | null;
  condition: string;
  price: string;
  stock: number;
  image_url: string;
  seller: { id: number; store_name: string; location: string };
}

type ProductCheck =
  | { status: 'available'; product: CartProduct }
  | { status: 'unavailable' }
  | { status: 'failed' };

/** One cart line with the product's current details and anything the shopper must fix. */
interface ReviewedLine {
  line: CartLine;
  product: CartProduct;
  /** Why the line cannot be bought as it is; such lines are left out of the estimate */
  problem: string;
  /** The price the shopper saw before, when it has changed since */
  previousPrice: string | null;
  lineCents: number;
}

interface SellerGroup {
  seller: CartProduct['seller'];
  lines: ReviewedLine[];
  subtotalCents: number;
}

const toCents = (price: string) => Math.round(Number(price) * 100);
const centsToMoney = (cents: number) => money(cents / 100);

function groupSubtotal(group: SellerGroup) {
  const hasIncludedLine = group.lines.some((reviewedLine) => !reviewedLine.problem);
  return hasIncludedLine ? centsToMoney(group.subtotalCents) : 'Not included';
}

async function checkProduct(productId: number, signal: AbortSignal): Promise<ProductCheck> {
  try {
    const { data } = await api.get<{ data: CartProduct }>(`/products/${productId}`, { signal });
    return { status: 'available', product: data };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { status: 'unavailable' };
    }
    if (signal.aborted) {
      throw error;
    }
    return { status: 'failed' };
  }
}

/**
 * Looks up the current details of each cart product. A product is fetched once, so changing a
 * quantity or removing another line does not send the requests again; `refresh` checks all of them.
 */
function useProductChecks(productIds: number[]) {
  const [checks, setChecks] = useState<Record<number, ProductCheck>>({});
  const [refreshCount, setRefreshCount] = useState(0);
  const requestedIds = useRef(new Set<number>());
  const productIdsKey = productIds.join(',');

  useEffect(() => {
    const controller = new AbortController();
    const ids = productIdsKey ? productIdsKey.split(',').map(Number) : [];
    const idsToCheck = ids.filter((id) => !requestedIds.current.has(id));
    const unfinishedIds = new Set(idsToCheck);

    for (const id of idsToCheck) {
      requestedIds.current.add(id);
      checkProduct(id, controller.signal)
        .then((check) => {
          unfinishedIds.delete(id);
          setChecks((currentChecks) => ({ ...currentChecks, [id]: check }));
        })
        .catch(() => {
          // The request was cancelled; the cleanup below lets the next run send it again.
        });
    }

    return () => {
      controller.abort();
      for (const id of unfinishedIds) {
        requestedIds.current.delete(id);
      }
    };
  }, [productIdsKey, refreshCount]);

  const refresh = useCallback(() => {
    requestedIds.current.clear();
    setRefreshCount((count) => count + 1);
  }, []);

  return { checks, refresh };
}

function reviewLine(line: CartLine, product: CartProduct): ReviewedLine {
  let problem = '';
  if (product.stock === 0) {
    problem = 'Out of stock. Remove it from your cart.';
  } else if (line.quantity > product.stock) {
    problem = `Only ${product.stock} left in stock. Lower the quantity to include it in your order.`;
  }

  const priceChanged = line.seen_price !== undefined && toCents(line.seen_price) !== toCents(product.price);
  return {
    line,
    product,
    problem,
    previousPrice: priceChanged ? line.seen_price ?? null : null,
    lineCents: toCents(product.price) * line.quantity,
  };
}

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
  const { checks, refresh } = useProductChecks(lines.map((line) => line.product_id));

  // Lines saved before prices were remembered get today's price, so later changes are flagged.
  useEffect(() => {
    for (const line of cart.lines) {
      const check = checks[line.product_id];
      if (!line.seen_price && check?.status === 'available') {
        try {
          cart.acceptPrice(line.product_id, check.product.price);
        } catch {
          // Without a saved price the line simply shows no price-change notice.
        }
      }
    }
  }, [cart, checks]);

  const sellerGroups = new Map<number, SellerGroup>();
  const unavailableLines: CartLine[] = [];
  const failedLines: CartLine[] = [];
  let uncheckedCount = 0;

  for (const line of lines) {
    const check = checks[line.product_id];
    if (!check) {
      uncheckedCount += 1;
    } else if (check.status === 'unavailable') {
      unavailableLines.push(line);
    } else if (check.status === 'failed') {
      failedLines.push(line);
    } else {
      const reviewedLine = reviewLine(line, check.product);
      const sellerId = check.product.seller.id;
      const group = sellerGroups.get(sellerId) ?? { seller: check.product.seller, lines: [], subtotalCents: 0 };
      group.lines.push(reviewedLine);
      if (!reviewedLine.problem) {
        group.subtotalCents += reviewedLine.lineCents;
      }
      sellerGroups.set(sellerId, group);
    }
  }

  const groups = [...sellerGroups.values()];
  const reviewedLines = groups.flatMap((group) => group.lines);
  const includedLines = reviewedLines.filter((reviewedLine) => !reviewedLine.problem);
  const totalCents = groups.reduce((sum, group) => sum + group.subtotalCents, 0);
  const itemCount = includedLines.reduce((sum, reviewedLine) => sum + reviewedLine.line.quantity, 0);
  const attentionCount = reviewedLines.length - includedLines.length + unavailableLines.length + failedLines.length;
  const priceChangeCount = reviewedLines.filter((reviewedLine) => reviewedLine.previousPrice).length;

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
