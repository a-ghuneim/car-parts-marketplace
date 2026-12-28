import { api } from '@/lib/api';
import type { Category, VehicleMake } from '@/types/api';

interface CatalogEntry {
  id: number;
  name: string;
}

const OLDEST_VEHICLE_YEAR = 1990;
const newestVehicleYear = new Date().getFullYear() + 1;
export const vehicleYears = Array.from(
  { length: newestVehicleYear - OLDEST_VEHICLE_YEAR + 1 },
  (_, index) => String(newestVehicleYear - index),
);

// The API has no icon field, so each category name maps to a drawing in PartGlyph.tsx.
// Names not listed here show the default nut.
const categoryIcons: Record<string, string> = {
  bodywork: 'door',
  brakes: 'disc',
  cooling: 'radiator',
  electrical: 'battery',
  filters: 'filter',
  lighting: 'headlight',
  suspension: 'shock',
  wheels: 'rim',
};

const categoryIcon = (name: string) => categoryIcons[name.trim().toLowerCase()] ?? null;

export async function getCategories(signal: AbortSignal): Promise<Category[]> {
  const { data } = await api.get<{ data: CatalogEntry[] }>('/categories', { signal });
  return data.map((category) => ({
    ...category,
    slug: String(category.id),
    icon: categoryIcon(category.name),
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
