import { useMemo, useState } from 'react';
import ReferenceSelect from '@/components/ui/ReferenceSelect';
import ManagementList from './ManagementList';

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
    <>
      <ReferenceSelect label="Category" path="/categories" value={categoryId} onChange={setCategoryId} />
      <ManagementList<Product>
        key={categoryId}
        title="My listings"
        path="/seller/products"
        extraParams={categoryFilter}
        filters={{ condition: ['NEW', 'USED'], status: ['ACTIVE', 'ARCHIVED', 'REMOVED'] }}
        headings={['Photo', 'Product', 'Category', 'Condition', 'Price', 'Stock', 'Status']}
        cells={(product) => [
          <img src={new URL(product.image_url, apiOrigin).href} width={60} alt={product.name} />,
          product.name,
          product.category.name,
          product.condition,
          product.price,
          product.stock,
          product.status,
        ]}
      />
    </>
  );
}
