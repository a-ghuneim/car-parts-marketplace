import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import AddToCartButton from '@/components/products/AddToCartButton';
import { Button, DataState, Skeleton, StockBadge } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { formatEnumLabel, money } from '@/lib/format';
import './product-details.css';

interface ProductDetailsData {
  id: number;
  name: string;
  description: string;
  part_number: string | null;
  condition: string;
  condition_notes: string | null;
  price: string;
  stock: number;
  image_url: string;
  category: { name: string };
  seller: { store_name: string; location: string };
  compatibilities: {
    id: number;
    car_make: string;
    car_model: string;
    year_from: number;
    year_to: number;
  }[];
}

export default function ProductDetails() {
  const { id = '' } = useParams();
  const loadProduct = useCallback(async (signal: AbortSignal) => {
    const response = await api.get<{ data: ProductDetailsData }>(`/products/${id}`, { signal });
    return response.data;
  }, [id]);
  const product = useAsync(loadProduct);
  usePageTitle(product.status === 'success' ? product.data.name : 'Product details');
  const apiOrigin = new URL(import.meta.env.VITE_API_URL ?? '/api', window.location.origin).origin;

  return (
    <section className="container page stack stack--lg">
      <Button as={Link} to="/shop" variant="ghost" size="sm">Back to shop</Button>
      <DataState
        state={product}
        onRetry={product.reload}
        skeleton={<Skeleton height={360} />}
      >
        {(item) => (
          <article className="panel product-details">
            <img
              className="product-details__image"
              src={new URL(item.image_url, apiOrigin).href}
              alt={`${item.name} product`}
            />
            <div className="product-details__body stack">
              <p className="product-details__category">{item.category.name}</p>
              <h1>{item.name}</h1>
              <p>{formatEnumLabel(item.condition)}</p>
              {item.part_number && <p>OEM / part number: {item.part_number}</p>}
              <p className="product-details__price">{money(Number(item.price))}</p>
              <StockBadge stock={item.stock} />
              <div className="product-details__purchase">
                <AddToCartButton productId={item.id} productName={item.name} price={item.price} stock={item.stock} />
              </div>
              <p>{item.description}</p>
              {item.condition_notes && (
                <section className="product-details__condition stack">
                  <h2>{item.condition === 'USED' ? 'Used part condition and known defects' : 'Condition notes'}</h2>
                  <p>{item.condition_notes}</p>
                </section>
              )}
              <p>Sold by {item.seller.store_name} · {item.seller.location}</p>
              <section className="product-details__compatibility stack">
                <h2>Seller-declared vehicle compatibility</h2>
                <p>Compatibility is seller-declared and is not guaranteed. Verify fitment with the seller before purchase.</p>
                {item.compatibilities.length > 0 ? (
                  <ul>
                    {item.compatibilities.map((vehicle) => (
                      <li key={vehicle.id}>
                        {vehicle.car_make} {vehicle.car_model}, {vehicle.year_from}–{vehicle.year_to}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No compatible vehicles have been declared.</p>
                )}
              </section>
            </div>
          </article>
        )}
      </DataState>
    </section>
  );
}

function ProductPurchaseAction({
  productId,
  stock,
  price,
  cartAvailable,
  addToCart,
}: {
  productId: number;
  stock: number;
  price: string;
  cartAvailable: boolean;
  addToCart: (id: number, quantity: number, stock: number, price: string) => void;
}) {
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const isOutOfStock = stock === 0;

  function handleAddToCart() {
    try {
      addToCart(productId, 1, stock, price);
      setMessage('Added to cart.');
      setIsError(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to add this product to the cart.');
      setIsError(true);
    }
  }

  return (
    <div className="product-details__purchase stack">
      <Button disabled={isOutOfStock || !cartAvailable} onClick={handleAddToCart}>
        {isOutOfStock ? 'Out of stock' : cartAvailable ? 'Add to cart' : 'Cart unavailable'}
      </Button>
      {message && <p role={isError ? 'alert' : 'status'}>{message}</p>}
      {message && !isError && (
        <Button as={Link} to="/cart" variant="secondary" size="sm">View cart</Button>
      )}
    </div>
  );
}
