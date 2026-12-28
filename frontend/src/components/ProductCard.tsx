import { Link } from 'react-router-dom';
import AddToCartButton from '@/components/products/AddToCartButton';
import { Skeleton, StockBadge } from '@/components/ui';
import { formatEnumLabel, money } from '@/lib/format';
import type { ProductSummary } from '@/types/api';
import './product-card.css';

const apiOrigin = new URL(import.meta.env.VITE_API_URL ?? '/api', window.location.origin).origin;

export default function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <article className="panel product-card">
      {/* The product name already links to the same page for keyboard and screen reader users. */}
      <Link to={`/products/${product.id}`} className="product-card__image" tabIndex={-1} aria-hidden="true">
        <img src={new URL(product.image_url, apiOrigin).href} alt="" loading="lazy" />
      </Link>
      <div className="product-card__body">
        <p className="product-card__category">{product.category.name}</p>
        <h2 className="product-card__name" title={product.name}>
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h2>
        <p className="product-card__part" title={product.part_number ?? undefined}>
          {product.part_number ? `OEM: ${product.part_number}` : 'No OEM number'}
        </p>
        <div className="product-card__status">
          <span>{formatEnumLabel(product.condition)}</span>
          <StockBadge stock={product.stock} />
        </div>
        <p className="product-card__seller" title={`${product.seller.store_name}, ${product.seller.location}`}>
          Sold by <strong>{product.seller.store_name}</strong>
        </p>
        <div className="product-card__footer">
          <p className="product-card__price">{money(Number(product.price))}</p>
          <AddToCartButton
            productId={product.id}
            productName={product.name}
            price={product.price}
            stock={product.stock}
            size="sm"
            fullWidth
          />
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="panel product-card">
      <div className="product-card__image"><Skeleton height="100%" /></div>
      <div className="product-card__body">
        <Skeleton height={18} width="35%" />
        <Skeleton height={28} />
        <Skeleton height={18} width="60%" />
        <Skeleton height={18} width="45%" />
        <Skeleton height={18} width="55%" />
        <div className="product-card__footer">
          <Skeleton height={24} width="35%" />
          <Skeleton height={36} />
        </div>
      </div>
    </div>
  );
}
