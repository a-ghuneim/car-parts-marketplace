import { api } from '@/lib/api';
import type { DashboardOverview, DashboardRole } from '@/types/api';

/**
 * PostgreSQL sends NUMERIC, SUM() and COUNT() results as strings ("92.00"), so totals are
 * turned into numbers here, once. Without this, adding them up would join the text instead.
 */
export async function getOverview(role: DashboardRole, signal: AbortSignal): Promise<DashboardOverview> {
  const overview = await api.get<DashboardOverview>(`/dashboard/${role}`, { signal });
  return {
    counts: Object.fromEntries(Object.entries(overview.counts).map(([name, count]) => [name, Number(count)])),
    week: overview.week.map((day) => ({ ...day, sales: Number(day.sales), orders: Number(day.orders) })),
    recentOrders: overview.recentOrders.map((order) => ({ ...order, total: Number(order.total) })),
  };
}
