import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import db from "../dist/config/database.js";
import { getSellerDashboard } from "../dist/services/dashboard.service.js";

test("seller dashboard metrics include only that seller's listings and orders", {
  skip: process.env.RUN_DB_TESTS !== "1" && "Set RUN_DB_TESTS=1 to run PostgreSQL dashboard tests",
}, async () => {
  const customer = await db("users")
    .where({ role: "customer", status: "active" })
    .first("id");
  const category = await db("categories").where({ is_active: true }).first("id");
  assert.ok(customer, "An active customer is required for this database test");
  assert.ok(category, "An active category is required for this database test");

  const suffix = randomUUID();
  const userIds = [];
  const sellerIds = [];
  const productIds = [];
  const orderIds = [];
  const sellerOrderIds = [];

  async function insertOrder() {
    const [order] = await db("orders")
      .insert({
        customer_id: customer.id,
        recipient_name: "Dashboard integration test",
        recipient_phone: "000-000-0000",
        shipping_address: "Temporary test address",
        total_amount: "1.00",
      })
      .returning("id");
    orderIds.push(order.id);
    return order.id;
  }

  async function insertSellerOrder(orderId, sellerId, subtotal, status) {
    const [sellerOrder] = await db("seller_orders")
      .insert({ order_id: orderId, seller_id: sellerId, subtotal, status })
      .returning("id");
    sellerOrderIds.push(sellerOrder.id);
  }

  try {
    const users = await db("users")
      .insert([
        {
          name: "Dashboard seller one",
          email: `dashboard-one-${suffix}@marketplace.test`,
          password_hash: "test-hash",
          role: "seller",
          status: "active",
        },
        {
          name: "Dashboard seller two",
          email: `dashboard-two-${suffix}@marketplace.test`,
          password_hash: "test-hash",
          role: "seller",
          status: "active",
        },
      ])
      .returning("id");
    userIds.push(...users.map(user => user.id));

    const sellers = await db("seller_profiles")
      .insert([
        {
          user_id: userIds[0],
          store_name: `Dashboard store one ${suffix}`,
          phone: "000-000-0000",
          location: "Test",
          approval_status: "approved",
        },
        {
          user_id: userIds[1],
          store_name: `Dashboard store two ${suffix}`,
          phone: "000-000-0000",
          location: "Test",
          approval_status: "approved",
        },
      ])
      .returning("id");
    sellerIds.push(...sellers.map(seller => seller.id));

    const [firstSellerId, otherSellerId] = sellerIds;
    const products = await db("products")
      .insert([
        {
          seller_id: firstSellerId,
          category_id: category.id,
          name: "Dashboard low stock test",
          description: "Temporary test product.",
          condition: "new",
          price: "1.00",
          stock: 2,
          image_url: "/favicon.svg",
          status: "active",
        },
        {
          seller_id: firstSellerId,
          category_id: category.id,
          name: "Dashboard out of stock test",
          description: "Temporary test product.",
          condition: "new",
          price: "1.00",
          stock: 0,
          image_url: "/favicon.svg",
          status: "active",
        },
        {
          seller_id: firstSellerId,
          category_id: category.id,
          name: "Dashboard archived test",
          description: "Temporary test product.",
          condition: "new",
          price: "1.00",
          stock: 1,
          image_url: "/favicon.svg",
          status: "archived",
        },
        {
          seller_id: firstSellerId,
          category_id: category.id,
          name: "Dashboard removed test",
          description: "Temporary test product.",
          condition: "new",
          price: "1.00",
          stock: 0,
          image_url: "/favicon.svg",
          status: "removed",
        },
        {
          seller_id: otherSellerId,
          category_id: category.id,
          name: "Other seller dashboard test",
          description: "Temporary test product.",
          condition: "new",
          price: "1.00",
          stock: 3,
          image_url: "/favicon.svg",
          status: "active",
        },
      ])
      .returning("id");
    productIds.push(...products.map(product => product.id));

    const pendingOrderId = await insertOrder();
    await insertSellerOrder(pendingOrderId, firstSellerId, "20.25", "pending");
    await insertSellerOrder(pendingOrderId, otherSellerId, "30.50", "pending");

    const deliveredOrderId = await insertOrder();
    await insertSellerOrder(deliveredOrderId, firstSellerId, "12.34", "delivered");

    const cancelledOrderId = await insertOrder();
    await insertSellerOrder(cancelledOrderId, firstSellerId, "99.99", "cancelled");

    const [firstSellerMetrics, otherSellerMetrics] = await Promise.all(
      sellerIds.map(sellerId => getSellerDashboard(sellerId)),
    );
    assert.deepEqual({
      product_count: firstSellerMetrics.product_count,
      low_stock_count: firstSellerMetrics.low_stock_count,
      out_of_stock_count: firstSellerMetrics.out_of_stock_count,
      pending_order_count: firstSellerMetrics.pending_order_count,
      delivered_sales_total: firstSellerMetrics.delivered_sales_total,
    }, {
      product_count: 3,
      low_stock_count: 1,
      out_of_stock_count: 1,
      pending_order_count: 1,
      delivered_sales_total: "12.34",
    });
    assert.deepEqual({
      product_count: otherSellerMetrics.product_count,
      low_stock_count: otherSellerMetrics.low_stock_count,
      out_of_stock_count: otherSellerMetrics.out_of_stock_count,
      pending_order_count: otherSellerMetrics.pending_order_count,
      delivered_sales_total: otherSellerMetrics.delivered_sales_total,
    }, {
      product_count: 1,
      low_stock_count: 1,
      out_of_stock_count: 0,
      pending_order_count: 1,
      delivered_sales_total: "0.00",
    });
  } finally {
    if (sellerOrderIds.length > 0) {
      await db("seller_orders").whereIn("id", sellerOrderIds).del();
    }
    if (orderIds.length > 0) {
      await db("orders").whereIn("id", orderIds).del();
    }
    if (productIds.length > 0) {
      await db("products").whereIn("id", productIds).del();
    }
    if (sellerIds.length > 0) {
      await db("seller_profiles").whereIn("id", sellerIds).del();
    }
    if (userIds.length > 0) {
      await db("users").whereIn("id", userIds).del();
    }
  }
});
