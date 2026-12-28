import { api } from '@/lib/api';
import type { AdminDashboard, SellerDashboard } from '@/types/api';

export async function getSellerDashboard(signal: AbortSignal): Promise<SellerDashboard> {
  const { data } = await api.get<{ data: SellerDashboard }>('/seller/dashboard', { signal });
  return data;
}

export async function getAdminDashboard(signal: AbortSignal): Promise<AdminDashboard> {
  const { data } = await api.get<{ data: AdminDashboard }>('/admin/dashboard', { signal });
  return data;
}
