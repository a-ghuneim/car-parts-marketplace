import { Link } from 'react-router-dom';
import { Button, Skeleton } from '@/components/ui';
import { centsToMoney, type CartReview } from '@/lib/cartReview';
import { money } from '@/lib/format';

export default function OrderSummary({ review, onAcceptPrices }: { review: CartReview; onAcceptPrices: () => void }) {
  const problemCount = review.unavailableLines.length + review.failedLines.length;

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

      {problemCount > 0 && (
        <p className="checkout-notice checkout-notice--problem">
          {problemCount} item(s) could not be checked or are no longer
          available. <Link to="/cart">Review your cart</Link>.
        </p>
      )}
      {review.changedPriceLines.length > 0 && (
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
