import { api } from '@/lib/api';
import type { Category, VehicleMake } from '@/types/api';

export async function getCategories(signal: AbortSignal): Promise<Category[]> {
  const {data}=await api.get<{data:{id:number;name:string}[]}>('/categories',{signal});
  return data.map(row=>({...row,slug:String(row.id),icon:null,subcategories:[]}));
}

export async function getVehicles(signal: AbortSignal): Promise<VehicleMake[]> {
  const {data}=await api.get<{data:{id:number;name:string}[]}>('/car-makes',{signal});
  return Promise.all(data.map(async make=>({...make,models:(await api.get<{data:{id:number;name:string}[]}>('/car-makes/'+make.id+'/models',{signal})).data})));
}

/** Shop page filtered to a category, or to one of its subcategories */
export function categoryUrl(category: string, subcategory?: string) {
  const query = new URLSearchParams({ category });
  if (subcategory) query.set('subcategory', subcategory);
  return `/shop?${query}`;
}

export const searchUrl = (text: string) => `/shop?${new URLSearchParams({ q: text })}`;
