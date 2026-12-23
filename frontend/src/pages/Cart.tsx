import { Button } from '@/components/ui';
import { useCart } from '@/context/useCart';

export default function Cart() {
  const cart = useCart();

  function renderCartContents() {
    if (!cart.available) {
      return <p>Cart available for guests and customers.</p>;
    }
    if (cart.lines.length === 0) {
      return <p>Your cart is empty.</p>;
    }

    return (
      <>
        <p>Review quantities and availability before purchase.</p>
        {cart.lines.map((line) => (
          <div key={line.product_id}>
            Product #{line.product_id} · Quantity {line.quantity}{' '}
            <Button onClick={() => cart.remove(line.product_id)}>Remove</Button>
          </div>
        ))}
        <Button onClick={cart.clear}>Clear cart</Button>
      </>
    );
  }

  return (
    <section className="container page stack">
      <h1>Shopping cart</h1>
      {cart.error && <p role="alert">{cart.error}</p>}
      {renderCartContents()}
    </section>
  );
}
