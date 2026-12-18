import { createContext, useContext, type ReactNode } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { getCategories } from '@/services/catalog';
import type { Category } from '@/types/api';

type CategoriesRequest = ReturnType<typeof useAsync<Category[]>>;

const CategoriesContext = createContext<CategoriesRequest | null>(null);

/** Loads the categories once and shares them between the navbar and the pages. */
export function CategoriesProvider({ children }: { children: ReactNode }) {
  const categories = useAsync(getCategories);
  return <CategoriesContext.Provider value={categories}>{children}</CategoriesContext.Provider>;
}

export function useCategories() {
  const categories = useContext(CategoriesContext);
  if (!categories) throw new Error('useCategories must be used inside CategoriesProvider');
  return categories;
}
