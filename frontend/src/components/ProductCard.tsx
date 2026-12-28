import { Link } from 'react-router-dom';
import { Skeleton, StockBadge } from '@/components/ui';
import { formatEnumLabel, money } from '@/lib/format';
import type { ProductSummary } from '@/types/api';
import './product-card.css';

const apiOrigin = new URL(import.meta.env.VITE_API_URL ?? '/api', window.location.origin).origin;

export default function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <article className="panel product-card">
      <img src={new URL(product.image_url, apiOrigin).href} alt="" />
      <div className="product-card__body">
        <p className="product-card__category">{product.category.name}</p>
        <h2><Link to={`/products/${product.id}`}>{product.name}</Link></h2>
        {product.part_number && <p className="product-card__part">OEM: {product.part_number}</p>}
        <p>{formatEnumLabel(product.condition)} · <StockBadge stock={product.stock} /></p>
        <div className="product-card__footer">
          <strong>{money(Number(product.price))}</strong>
          <span>{product.seller.store_name}</span>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="panel product-card product-card--loading">
      <Skeleton height={180} />
      <div className="product-card__body">
        <Skeleton height={18} width="35%" />
        <Skeleton height={28} />
        <Skeleton height={18} width="60%" />
      </div>
    </div>
  );
}
