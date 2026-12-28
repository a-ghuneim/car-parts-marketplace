import { useCallback, useState } from 'react';
import { Button, DataState, Skeleton, StatusBadge, StockBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { formatEnumLabel, money } from '@/lib/format';
import type { ProductSummary } from '@/types/api';
import { useAsync } from '@/hooks/useAsync';
import ManagementList, { ConfirmAction } from './ManagementList';
import './admin-products.css';

interface AdminProduct extends ProductSummary {
  status: string;
}

interface AdminProductDetails extends AdminProduct {
  description: string;
  condition_notes: string | null;
  compatibilities: {
    car_make: string;
    car_model: string;
    year_from: number;
    year_to: number;
  }[];
}

export default function AdminProducts() {
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  return (
    <div className="stack stack--lg">
      <ManagementList<AdminProduct>
        title="Product listings"
        path="/admin/products"
        filters={[
          { name: 'status', label: 'Status', options: ['ACTIVE', 'ARCHIVED', 'REMOVED'] },
          { name: 'condition', label: 'Condition', options: ['NEW', 'USED'] },
        ]}
        columns={[
          { label: 'Product', className: 'table-primary', cell: (product) => product.name },
          { label: 'Seller', cell: (product) => product.seller.store_name },
          { label: 'Category', cell: (product) => product.category.name },
          { label: 'Condition', cell: (product) => formatEnumLabel(product.condition) },
          { label: 'Stock', cell: (product) => <StockBadge stock={product.stock} /> },
          { label: 'Status', cell: (product) => <StatusBadge status={product.status} /> },
        ]}
        actions={(product, reload) => (
          <>
            <Button size="sm" variant="ghost" onClick={() => setSelectedProductId(product.id)}>
              Details
            </Button>
            {product.status !== 'REMOVED' && (
              <ConfirmAction
                label="Remove"
                subject={product.name}
                onConfirm={async () => {
                  await api.patch(`/admin/products/${product.id}/status`, { status: 'REMOVED' });
                  setSelectedProductId(currentId => currentId === product.id ? null : currentId);
                  reload();
                }}
              />
            )}
          </>
        )}
      />
      <p className="admin-products__notice">Removed listings are hidden from customers and retained for order history.</p>
      {selectedProductId !== null && (
        <AdminProductDetail
          key={selectedProductId}
          productId={selectedProductId}
          onClose={() => setSelectedProductId(null)}
        />
      )}
    </div>
  );
}

function AdminProductDetail({
  productId,
  onClose,
}: {
  productId: number;
  onClose: () => void;
}) {
  const load = useCallback(async (signal: AbortSignal) => {
    const response = await api.get<{ data: AdminProductDetails }>(`/admin/products/${productId}`, { signal });
    return response.data;
  }, [productId]);
  const product = useAsync(load);
  const apiOrigin = new URL(import.meta.env.VITE_API_URL ?? '/api', window.location.origin).origin;

  return (
    <section className="panel admin-product-detail stack">
      <div className="admin-product-detail__header">
        <h2>Product details</h2>
        <Button size="sm" variant="ghost" onClick={onClose}>Close</Button>
      </div>
      <DataState
        state={product}
        onRetry={product.reload}
        skeleton={<Skeleton height={220} />}
      >
        {(item) => (
          <div className="admin-product-detail__content">
            <img
              className="admin-product-detail__image"
              src={new URL(item.image_url, apiOrigin).href}
              alt={`${item.name} product`}
            />
            <div className="stack">
              <div className="admin-product-detail__heading">
                <h3>{item.name}</h3>
                <StatusBadge status={item.status} />
              </div>
              <p>{item.category.name} · {formatEnumLabel(item.condition)}</p>
              {item.part_number && <p>OEM / part number: {item.part_number}</p>}
              <p>{money(Number(item.price))}</p>
              <StockBadge stock={item.stock} />
              <p>{item.description}</p>
              {item.condition_notes && (
                <section className="stack">
                  <h4>Condition notes</h4>
                  <p>{item.condition_notes}</p>
                </section>
              )}
              <p>Sold by {item.seller.store_name} · {item.seller.location}</p>
              <section className="stack">
                <h4>Seller-declared compatibility</h4>
                {item.compatibilities.length > 0 ? (
                  <ul>
                    {item.compatibilities.map(vehicle => (
                      <li key={`${vehicle.car_make}-${vehicle.car_model}-${vehicle.year_from}-${vehicle.year_to}`}>
                        {vehicle.car_make} {vehicle.car_model}, {vehicle.year_from}–{vehicle.year_to}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No compatible vehicles have been declared.</p>
                )}
              </section>
            </div>
          </div>
        )}
      </DataState>
    </section>
  );
}
