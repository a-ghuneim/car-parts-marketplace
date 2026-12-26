import { cx } from '@/lib/cx';

export default function StockBadge({ stock }: { stock: number }) {
  const isAvailable = stock > 0;

  return (
    <span className={cx('stock-badge', isAvailable ? 'stock-badge--available' : 'stock-badge--unavailable')}>
      {isAvailable ? `${stock} in stock` : 'Out of stock'}
    </span>
  );
}
