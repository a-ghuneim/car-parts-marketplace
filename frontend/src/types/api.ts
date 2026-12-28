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

/** Product summary returned by GET /api/products */
export interface ProductSummary {
  id: number;
  name: string;
  part_number: string | null;
  condition: 'NEW' | 'USED';
  price: string;
  stock: number;
  image_url: string;
  category: { id: number; name: string };
  seller: { id: number; store_name: string; location: string };
}

/** The catalog service combines GET /api/car-makes and GET /api/car-makes/:id/models. */
export interface VehicleMake {
  id: number;
  name: string;
  models: { id: number; name: string }[];
}

export type DashboardRole = 'seller' | 'admin';

/** GET /api/seller/dashboard (docs/API.md section 11) */
export interface SellerDashboard {
  product_count: number;
  low_stock_count: number;
  out_of_stock_count: number;
  pending_order_count: number;
  /** Decimal string, such as "820.00" */
  delivered_sales_total: string;
}

/** GET /api/admin/dashboard (docs/API.md section 11) */
export interface AdminDashboard {
  user_count: number;
  seller_count: number;
  pending_seller_count: number;
  active_listing_count: number;
  order_count: number;
}
