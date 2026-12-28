import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, DataState, Input, Pagination, Select } from '@/components/ui';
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
  const selectedCondition = searchParams.get('condition')?.toUpperCase() ?? '';
  const selectedCategoryId = searchParams.get('category_id') ?? searchParams.get('category') ?? '';
  const selectedMakeId = searchParams.get('make_id') ?? '';
  const selectedModelId = searchParams.get('model_id') ?? '';
  const urlSearch = searchParams.get('search') ?? searchParams.get('q') ?? '';
  const [searchTerm, setSearchTerm] = useState(urlSearch);

  const updateFilter = useCallback((name: string, value: string) => {
    const nextParams = new URLSearchParams(searchParams);

    // Old links can use shorter filter names. Clear the old name when the filter changes.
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

    // Each vehicle choice depends on the selection above it.
    if (name === 'make_id') {
      nextParams.delete('model_id');
    }
    if (name === 'make_id' || name === 'model_id') {
      nextParams.delete('year');
    }
    nextParams.delete('page');
    setSearchParams(nextParams);
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    setSearchTerm(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const search = searchTerm.trim();
    if (search === urlSearch.trim()) {
      return;
    }

    const timeout = window.setTimeout(() => updateFilter('search', search), 400);

    return () => window.clearTimeout(timeout);
  }, [searchTerm, updateFilter, urlSearch]);

  const load = useCallback((signal: AbortSignal) => api.get<ProductResponse>('/products', {
    signal,
    params: {
      page,
      limit: 20,
      search: searchParams.get('q') || urlSearch || undefined,
      category_id: searchParams.get('category') ?? (selectedCategoryId || undefined),
      condition: selectedCondition || undefined,
      min_price: searchParams.get('min_price') || undefined,
      max_price: searchParams.get('max_price') || undefined,
      in_stock: searchParams.get('in_stock') || undefined,
      sort: searchParams.get('sort') || undefined,
      make_id: selectedMakeId || undefined,
      model_id: selectedModelId || undefined,
      year: searchParams.get('year') || undefined,
    },
  }), [page, searchParams, selectedCategoryId, selectedCondition, selectedMakeId, selectedModelId, urlSearch]);

  const products = useAsync(load);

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
  const models = makes.find(make => String(make.id) === selectedMakeId)?.models ?? [];
  let makePlaceholder = 'Any make';
  if (vehicles.status === 'loading') {
    makePlaceholder = 'Loading makes';
  } else if (makes.length === 0) {
    makePlaceholder = 'No makes available';
  }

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
            value={selectedCategoryId}
            onChange={(event) => updateFilter('category_id', event.target.value)}
          />
          <Select
            label="Condition"
            placeholder="Any condition"
            options={[
              { value: 'NEW', label: 'New' },
              { value: 'USED', label: 'Used' },
            ]}
            value={selectedCondition}
            onChange={(event) => updateFilter('condition', event.target.value)}
          />
          {vehicles.status === 'error' && (
            <DataState state={vehicles} onRetry={vehicles.reload}>{() => null}</DataState>
          )}
          <Select
            label="Make"
            placeholder={makePlaceholder}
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
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                <Pagination
                  className="shop-pagination"
                  label="Shop pages"
                  page={page}
                  totalPages={response.meta.total_pages}
                  onPageChange={setPage}
                />
              </>
            )}
          </DataState>
        </div>
      </div>
    </section>
  );
}
