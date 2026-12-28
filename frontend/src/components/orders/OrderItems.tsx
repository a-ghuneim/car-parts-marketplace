import { Link } from 'react-router-dom';
import { money } from '@/lib/format';
import type { OrderItem } from '@/lib/orders';
import './orders.css';

export default function OrderItems({ items }: { items: OrderItem[] }) {
  return (
    <ul className="order-items">
      {items.map((item) => (
        <li key={item.id}>
          <span className="order-item__name">
            <Link to={`/products/${item.product_id}`}>{item.product_name}</Link>
            <small>
              {item.product_condition === 'USED' ? 'Used' : 'New'} · {item.quantity} × {money(Number(item.unit_price))}
            </small>
          </span>
          <span className="order-item__total">{money(Number(item.line_total))}</span>
        </li>
      ))}
    </ul>
  );
}
