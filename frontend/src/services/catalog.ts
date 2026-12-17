import { api } from '@/lib/api';
import type { Category, VehicleMake } from '@/types/api';

export const getCategories = (signal: AbortSignal) => api.get<Category[]>('/categories', { signal });

export const getVehicles = (signal: AbortSignal) => api.get<VehicleMake[]>('/vehicles', { signal });

/** Shop page filtered to a category, or to one of its subcategories */
export function categoryUrl(category: string, subcategory?: string) {
  const query = new URLSearchParams({ category });
  if (subcategory) query.set('subcategory', subcategory);
  return `/shop?${query}`;
}

export const searchUrl = (text: string) => `/shop?${new URLSearchParams({ q: text })}`;
