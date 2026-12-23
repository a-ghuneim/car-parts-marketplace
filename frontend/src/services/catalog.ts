import { api } from '@/lib/api';
import type { Category, VehicleMake } from '@/types/api';

interface CatalogEntry {
  id: number;
  name: string;
}

export async function getCategories(signal: AbortSignal): Promise<Category[]> {
  const { data } = await api.get<{ data: CatalogEntry[] }>('/categories', { signal });
  return data.map((category) => ({
    ...category,
    slug: String(category.id),
    icon: null,
    subcategories: [],
  }));
}

export async function getVehicles(signal: AbortSignal): Promise<VehicleMake[]> {
  const { data: makes } = await api.get<{ data: CatalogEntry[] }>('/car-makes', { signal });
  const makesWithModels = makes.map(async (make) => {
    const { data: models } = await api.get<{ data: CatalogEntry[] }>(`/car-makes/${make.id}/models`, { signal });
    return { ...make, models };
  });

  // Start the model requests together so the picker can load sooner.
  return Promise.all(makesWithModels);
}

/** Shop page filtered to a category, or to one of its subcategories */
export function categoryUrl(category: string, subcategory?: string) {
  const query = new URLSearchParams({ category });
  if (subcategory) query.set('subcategory', subcategory);
  return `/shop?${query}`;
}

export const searchUrl = (text: string) => `/shop?${new URLSearchParams({ q: text })}`;
