// Shapes the Express API sends. Keep these in step with the backend.

export interface Subcategory {
  id: number;
  name: string;
  slug: string;
  /** Name of a drawing in PartGlyph.tsx. Anything else shows a default nut. */
  icon: string | null;
}

/** GET /api/categories */
export interface Category extends Subcategory {
  subcategories: Subcategory[];
}

/** The catalog service combines GET /api/car-makes and GET /api/car-makes/:id/models. */
export interface VehicleMake {
  id: number;
  name: string;
  models: { id: number; name: string }[];
}

export type DashboardRole = 'seller' | 'admin';
export type OrderStatus = 'pending' | 'shipped' | 'delivered' | 'cancelled';

export interface DayTotal {
  /** YYYY-MM-DD */
  date: string;
  sales: number;
  orders: number;
}

export interface RecentOrder {
  id: number;
  part: string;
  car: string | null;
  total: number;
  status: OrderStatus;
}

/** GET /api/dashboard/seller and GET /api/dashboard/admin */
export interface DashboardOverview {
  /** Things waiting for this person, by name. Which names each role uses is set in Overview.tsx. */
  counts: Record<string, number>;
  week: DayTotal[];
  recentOrders: RecentOrder[];
}
