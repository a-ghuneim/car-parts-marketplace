import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, StatusBadge } from '@/components/ui';
import ReferenceSelect from '@/components/ui/ReferenceSelect';
import { api } from '@/lib/api';
import { formatEnumLabel, money } from '@/lib/format';
import ManagementList, { ConfirmAction } from './ManagementList';

interface Product {
  id: number;
  name: string;
  image_url: string;
  category: { name: string };
  price: string;
  stock: number;
  status: string;
  condition: string;
}

export default function SellerProducts() {
  const [categoryId, setCategoryId] = useState('');
  const apiOrigin = new URL(import.meta.env.VITE_API_URL ?? '/api', window.location.origin).origin;
  const categoryFilter = useMemo<Record<string, string> | undefined>(() => {
    return categoryId ? { category_id: categoryId } : undefined;
  }, [categoryId]);

  return (
    <ManagementList<Product>
      title="My listings"
      path="/seller/products"
      extraParams={categoryFilter}
      extraFilters={(resetFilters) => (
        <ReferenceSelect
          label="Category"
          placeholder="All"
          path="/categories"
          value={categoryId}
          onChange={(value) => {
            setCategoryId(value);
            resetFilters();
          }}
        />
      )}
      filters={[
        { name: 'condition', label: 'Condition', options: ['NEW', 'USED'] },
        { name: 'status', label: 'Status', options: ['ACTIVE', 'ARCHIVED', 'REMOVED'] },
      ]}
      actions={(product, reload) => product.status === 'REMOVED' ? (
        <span>Read only</span>
      ) : (
        <>
          <Button as={Link} to={`/dashboard/listings/${product.id}`} size="sm" variant="ghost">
            Edit
          </Button>
          <ConfirmAction
            label={product.status === 'ACTIVE' ? 'Archive' : 'Restore'}
            subject={product.name}
            onConfirm={async () => {
              const data = new FormData();
              data.set('data', JSON.stringify({
                status: product.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE',
              }));
              await api.patch(`/products/${product.id}`, data);
              reload();
            }}
          />
        </>
      )}
      columns={[
        {
          label: 'Photo',
          cell: (product) => <img className="listing-photo" src={new URL(product.image_url, apiOrigin).href} alt="" />,
        },
        { label: 'Product', className: 'table-primary', cell: (product) => product.name },
        { label: 'Category', cell: (product) => product.category.name },
        { label: 'Condition', cell: (product) => formatEnumLabel(product.condition) },
        { label: 'Price', className: 'table-number', cell: (product) => money(Number(product.price)) },
        { label: 'Stock', className: 'table-number', cell: (product) => product.stock },
        { label: 'Status', cell: (product) => <StatusBadge status={product.status} /> },
      ]}
    />
  );
}
