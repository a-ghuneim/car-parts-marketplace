import { useCart } from '@/context/useCart';
import { Button } from '@/components/ui';
export default function Cart(){
 const cart=useCart();
 return <section className="container page stack"><h1>Shopping cart</h1>
 {cart.error && <p role="alert">{cart.error}</p>}
 {!cart.available ? <p>Cart available for guests and customers.</p> : !cart.lines.length ? <p>Your cart is empty.</p> : <>
 <p>Review quantities and availability before purchase.</p>
 {cart.lines.map(line=><div key={line.product_id}>Product #{line.product_id} · Quantity {line.quantity} <Button onClick={()=>cart.remove(line.product_id)}>Remove</Button></div>)}
 <Button onClick={cart.clear}>Clear cart</Button></>}</section>;
}
