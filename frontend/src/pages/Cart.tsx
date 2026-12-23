import { Button } from '@/components/ui';
import { useCart } from '@/context/useCart';
import { usePageTitle } from '@/hooks/usePageTitle';
import './cart.css';

export default function Cart() {
  usePageTitle('Shopping cart');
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
        <ul className="cart__lines">
          {cart.lines.map((line) => (
            <li className="row" key={line.product_id}>
              <div>
                <strong>Product #{line.product_id}</strong>
                <p>Quantity {line.quantity}</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => cart.remove(line.product_id)}>Remove</Button>
            </li>
          ))}
        </ul>
        <div className="row"><Button variant="secondary" onClick={cart.clear}>Clear cart</Button></div>
      </>
    );
  }

  return (
    <section className="container page stack stack--lg">
      <h1>Shopping cart</h1>
      <div className="panel form-panel stack">
        {cart.error && <p className="form-message" role="alert">{cart.error}</p>}
        {renderCartContents()}
      </div>
    </section>
  );
}
