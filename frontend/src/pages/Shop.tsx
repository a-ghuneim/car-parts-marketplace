import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AddToCartButton from '@/components/products/AddToCartButton';
import { Button, DataState, Input, Select, Skeleton, StockBadge } from '@/components/ui';
import { Button, DataState, Input, Select } from '@/components/ui';
import ProductCard, { ProductCardSkeleton } from '@/components/ProductCard';
import { useCategories } from '@/context/CategoriesContext';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { getVehicles, vehicleYears } from '@/services/catalog';
import type { ProductSummary } from '@/types/api';
import './shop.css';

interface ProductResponse {
  data: ProductSummary[];
  meta: { page: number; limit: number; total: number; total_pages: number };
}

export default function Shop() {
  usePageTitle('Shop parts');
  const [searchParams, setSearchParams] = useSearchParams();
  const categories = useCategories();
  const vehicles = useAsync(getVehicles);
  const page = Math.max(Number(searchParams.get('page') ?? '1') || 1, 1);
  const urlSearch = searchParams.get('search') ?? searchParams.get('q') ?? '';
  const [searchTerm, setSearchTerm] = useState(urlSearch);

  useEffect(() => {
    setSearchTerm(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const search = searchTerm.trim();
    if (search === urlSearch.trim()) {
      return;
    }

    const timeout = window.setTimeout(() => {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('q');
      if (search) {
        nextParams.set('search', search);
      } else {
        nextParams.delete('search');
      }
      nextParams.delete('page');
      setSearchParams(nextParams);
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [searchParams, searchTerm, setSearchParams, urlSearch]);

  const load = useCallback((signal: AbortSignal) => {
    const params: Record<string, string | number> = { page, limit: 20 };
    for (const key of [
      'search',
      'category_id',
      'condition',
      'min_price',
      'max_price',
      'in_stock',
      'sort',
      'make_id',
      'model_id',
      'year',
    ]) {
      const value = searchParams.get(key);
      if (value) params[key] = value;
    }
    const query = searchParams.get('q');
    if (query) params.search = query;
    if (searchParams.has('category')) params.category_id = searchParams.get('category') ?? '';
    return api.get<ProductResponse>('/products', { signal, params });
  }, [page, searchParams]);

  const products = useAsync(load);

  function updateFilter(name: string, value: string) {
    const nextParams = new URLSearchParams(searchParams);
    if (name === 'search') {
      nextParams.delete('q');
    }
    if (name === 'category_id') {
      nextParams.delete('category');
    }
    if (value) {
      nextParams.set(name, value);
    } else {
      nextParams.delete(name);
    }
    if (name === 'make_id') {
      nextParams.delete('model_id');
      nextParams.delete('year');
    }
    if (name === 'model_id') {
      nextParams.delete('year');
    }
    nextParams.delete('page');
    setSearchParams(nextParams);
  }

  function clearFilters() {
    setSearchParams({});
  }

  function setPage(nextPage: number) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('page', String(nextPage));
    setSearchParams(nextParams);
  }

  const categoryOptions = categories.status === 'success'
    ? categories.data.map(category => ({ value: String(category.id), label: category.name }))
    : [];
  const makes = vehicles.status === 'success' ? vehicles.data : [];
  const selectedMakeId = searchParams.get('make_id') ?? '';
  const selectedModelId = searchParams.get('model_id') ?? '';
  const models = makes.find(make => String(make.id) === selectedMakeId)?.models ?? [];

  return (
    <section className="container page stack stack--lg">
      <h1>Shop parts</h1>
      <div className="shop-layout">
        <aside className="panel shop-filters" aria-label="Product filters">
          <Input
            label="Search"
            type="search"
            placeholder="Name or OEM number"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
          <Select
            label="Category"
            placeholder="All categories"
            options={categoryOptions}
            value={searchParams.get('category_id') ?? searchParams.get('category') ?? ''}
            onChange={(event) => updateFilter('category_id', event.target.value)}
          />
          <Select
            label="Condition"
            placeholder="Any condition"
            options={[
              { value: 'NEW', label: 'New' },
              { value: 'USED', label: 'Used' },
            ]}
            value={searchParams.get('condition') ?? ''}
            onChange={(event) => updateFilter('condition', event.target.value)}
          />
          {vehicles.status === 'error' && (
            <DataState state={vehicles} onRetry={vehicles.reload}>{() => null}</DataState>
          )}
          <Select
            label="Make"
            placeholder={vehicles.status === 'loading' ? 'Loading makes' : makes.length ? 'Any make' : 'No makes available'}
            options={makes.map(make => ({ value: String(make.id), label: make.name }))}
            value={selectedMakeId}
            disabled={vehicles.status !== 'success' || makes.length === 0}
            onChange={(event) => updateFilter('make_id', event.target.value)}
          />
          <Select
            label="Model"
            placeholder="Any model"
            options={models.map(model => ({ value: String(model.id), label: model.name }))}
            value={selectedModelId}
            disabled={!selectedMakeId || models.length === 0}
            onChange={(event) => updateFilter('model_id', event.target.value)}
          />
          <Select
            label="Year"
            placeholder={selectedModelId ? 'Any year' : 'Select a model first'}
            options={vehicleYears}
            value={searchParams.get('year') ?? ''}
            disabled={!selectedModelId}
            onChange={(event) => updateFilter('year', event.target.value)}
          />
          <p className="shop-filters__note">Vehicle compatibility is seller-declared. Verify fitment with the seller before purchase.</p>
          <div className="shop-filters__prices">
            <Input
              label="Min price"
              type="number"
              min="0"
              step="0.01"
              unit="USD"
              value={searchParams.get('min_price') ?? ''}
              onChange={(event) => updateFilter('min_price', event.target.value)}
            />
            <Input
              label="Max price"
              type="number"
              min="0"
              step="0.01"
              unit="USD"
              value={searchParams.get('max_price') ?? ''}
              onChange={(event) => updateFilter('max_price', event.target.value)}
            />
          </div>
          <Select
            label="Availability"
            placeholder="All"
            options={[
              { value: 'true', label: 'In stock' },
              { value: 'false', label: 'Out of stock' },
            ]}
            value={searchParams.get('in_stock') ?? ''}
            onChange={(event) => updateFilter('in_stock', event.target.value)}
          />
          <Select
            label="Sort"
            options={[
              { value: 'newest', label: 'Newest' },
              { value: 'price_asc', label: 'Price: low to high' },
              { value: 'price_desc', label: 'Price: high to low' },
            ]}
            value={searchParams.get('sort') ?? 'newest'}
            onChange={(event) => updateFilter('sort', event.target.value)}
          />
          <Button type="button" variant="secondary" onClick={clearFilters}>Clear filters</Button>
        </aside>

        <div className="shop-results">
          <DataState
            state={products}
            onRetry={products.reload}
            skeleton={<div className="shop-grid"><ProductCardSkeleton /><ProductCardSkeleton /><ProductCardSkeleton /></div>}
            isEmpty={(response) => response.data.length === 0}
            empty="No parts match your filters."
          >
            {(response) => (
              <>
                <p className="shop-results__count">{response.meta.total} {response.meta.total === 1 ? 'part' : 'parts'} found</p>
                <div className="shop-grid">
                  {response.data.map((product) => (
                    <article className="panel shop-card" key={product.id}>
                      {/* The name below is the link screen readers use, so the photo link is skipped. */}
                      <Link to={`/products/${product.id}`} className="shop-card__image" tabIndex={-1} aria-hidden="true">
                        <img src={new URL(product.image_url, apiOrigin).href} alt="" loading="lazy" />
                      </Link>
                      <div className="shop-card__body">
                        <p className="shop-card__category">{product.category.name}</p>
                        <h2 className="shop-card__name" title={product.name}>
                          <Link to={`/products/${product.id}`}>{product.name}</Link>
                        </h2>
                        <p className="shop-card__part" title={product.part_number ?? undefined}>
                          {product.part_number ? `OEM: ${product.part_number}` : 'No OEM number'}
                        </p>
                        <div className="shop-card__status">
                          <span>{formatEnumLabel(product.condition)}</span>
                          <StockBadge stock={product.stock} />
                        </div>
                        <p className="shop-card__seller" title={`${product.seller.store_name}, ${product.seller.location}`}>
                          Sold by <strong>{product.seller.store_name}</strong>
                        </p>
                        <div className="shop-card__footer">
                          <p className="shop-card__price">{money(Number(product.price))}</p>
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
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                <div className="shop-pagination">
                  <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                  <span>Page {page}{response.meta.total_pages > 0 && ` of ${response.meta.total_pages}`}</span>
                  <Button size="sm" variant="ghost" disabled={page >= response.meta.total_pages} onClick={() => setPage(page + 1)}>Next</Button>
                </div>
              </>
            )}
          </DataState>
        </div>
      </div>
    </section>
  );
}
