import db from "../config/database.js";

// Metrics are lifetime totals, as docs/API.md section 11 defines them.
// COUNT(*) is cast to int so PostgreSQL sends numbers instead of strings.

export async function getSellerDashboard(sellerId: number) {
  const [products, orders] = await Promise.all([
    db("products")
      .where("seller_id", sellerId)
      .first(db.raw(`
        count(*) FILTER (WHERE status <> 'removed')::int AS product_count,
        count(*) FILTER (WHERE status = 'active' AND stock BETWEEN 1 AND 3)::int AS low_stock_count,
        count(*) FILTER (WHERE status = 'active' AND stock = 0)::int AS out_of_stock_count
      `)),
    db("seller_orders")
      .where("seller_id", sellerId)
      .first(db.raw(`
        count(*) FILTER (WHERE status = 'pending')::int AS pending_order_count,
        coalesce(sum(subtotal) FILTER (WHERE status = 'delivered'), 0)::numeric(14, 2) AS delivered_sales_total
      `)),
  ]);

  return { ...products, ...orders };
}

export async function getAdminDashboard() {
  const [users, pendingSellers, listings, orders] = await Promise.all([
    db("users").first(db.raw(`
      count(*)::int AS user_count,
      count(*) FILTER (WHERE role = 'seller')::int AS seller_count
    `)),
    db("seller_profiles").where("approval_status", "pending").first(db.raw("count(*)::int AS pending_seller_count")),
    // A listing is visible when it is active and its seller, seller account and category are all live.
    db("products as p")
      .join("seller_profiles as s", "s.id", "p.seller_id")
      .join("users as u", "u.id", "s.user_id")
      .join("categories as c", "c.id", "p.category_id")
      .where({ "p.status": "active", "s.approval_status": "approved", "u.status": "active", "c.is_active": true })
      .first(db.raw("count(*)::int AS active_listing_count")),
    db("orders").first(db.raw("count(*)::int AS order_count")),
  ]);

  return { ...users, ...pendingSellers, ...listings, ...orders };
}
