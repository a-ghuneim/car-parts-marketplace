import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { orderStatusFiltersSchema, updateSellerOrderStatusSchema } from "../dist/validators/orders.validator.js";

test("order filters and status updates only accept supported values", () => {
  assert.deepEqual(orderStatusFiltersSchema.parse({ status: "SHIPPED", page: "2" }), {
    status: "SHIPPED", page: 2, limit: 10,
  });
  assert.equal(updateSellerOrderStatusSchema.safeParse({ status: "shipped" }).success, false);
  assert.equal(updateSellerOrderStatusSchema.safeParse({ status: "CANCELLED", seller_id: 1 }).success, false);
});

const schema = `order_fulfillment_test_${randomBytes(4).toString("hex")}`;
let db;
let orders;
let sellerOrders;
let customer;
let pads;
let caliper;
let airFilter;

const delivery = {
  recipient_name: "Test Recipient",
  recipient_phone: "012345",
  shipping_address: "Test Address",
  notes: "Deliver in the morning",
};

function placeOrder(...items) {
  return orders.placeOrder(customer.id, { ...delivery, items });
}

async function stockOf(productId) {
  const product = await db("products").where("id", productId).first("stock");
  return product.stock;
}

describe("order fulfillment in PostgreSQL", { skip: process.env.RUN_DB_TESTS !== "1" && "Set RUN_DB_TESTS=1" }, () => {
  before(async () => {
    process.env.PGOPTIONS = `-c search_path=${schema}`;
    ({ default: db } = await import("../dist/config/database.js"));
    orders = await import("../dist/services/orders.service.js");
    sellerOrders = await import("../dist/services/seller-orders.service.js");
    const { seed } = await import("../dist/database/seeds/01_marketplace.js");
    await db.raw("CREATE SCHEMA ??", [schema]);
    await db.migrate.latest({ directory: "dist/database/migrations", loadExtensions: [".js"] });
    await seed(db);
    await db("orders").update({ created_at: new Date(0) });
    await db("seller_orders").update({ created_at: new Date(0) });

    customer = await db("users").where("email", "customer1@marketplace.test").first("id", "name");
    pads = await db("products").where("part_number", "DEMO-1001").first("id", "seller_id", "price");
    caliper = await db("products").where("part_number", "DEMO-1002").first("id", "seller_id");
    airFilter = await db("products").where("part_number", "DEMO-1004").first("id");
  });

  after(async () => {
    if (db) {
      await db.raw("DROP SCHEMA IF EXISTS ?? CASCADE", [schema]);
      await db.destroy();
    }
  });

  test("seller orders are private, while admins can filter an order and still see all its portions", async () => {
    const order = await placeOrder(
      { product_id: pads.id, quantity: 2 },
      { product_id: caliper.id, quantity: 1 },
    );
    const [padsOrder, caliperOrder] = order.seller_orders;
    const sellerPage = await sellerOrders.listSellerOrders(pads.seller_id, { page: 1, limit: 1 });
    assert.equal(sellerPage.data[0].id, padsOrder.id);
    assert.equal(sellerPage.data[0].order_id, order.id);
    assert.equal(sellerPage.data[0].notes, delivery.notes);
    assert.deepEqual(sellerPage.data[0].items.map(item => item.product_id), [pads.id]);
    await assert.rejects(sellerOrders.getSellerOrder(pads.seller_id, caliperOrder.id), { statusCode: 404 });
    await assert.rejects(
      sellerOrders.updateSellerOrderStatus(pads.seller_id, caliperOrder.id, "CONFIRMED"),
      { statusCode: 404 },
    );

    const updated = await sellerOrders.updateSellerOrderStatus(null, caliperOrder.id, "CONFIRMED");
    assert.equal(updated.status, "CONFIRMED");
    const adminPage = await orders.listAdminOrders({ status: "CONFIRMED", page: 1, limit: 1 });
    assert.equal(adminPage.data[0].id, order.id);
    assert.deepEqual(adminPage.data[0].customer, customer);
    assert.deepEqual(adminPage.data[0].seller_orders.map(portion => portion.status), ["PENDING", "CONFIRMED"]);
    const detail = await orders.getAdminOrder(order.id);
    assert.deepEqual(detail.customer, customer);
    assert.deepEqual(detail.seller_orders.map(portion => portion.items[0].product_id), [pads.id, caliper.id]);
  });

  test("status changes follow the allowed steps and show up in customer tracking", async () => {
    const order = await placeOrder({ product_id: pads.id, quantity: 1 });
    const [portion] = order.seller_orders;
    await assert.rejects(
      sellerOrders.updateSellerOrderStatus(pads.seller_id, portion.id, "SHIPPED"),
      { statusCode: 409, code: "INVALID_STATUS_TRANSITION" },
    );

    for (const status of ["CONFIRMED", "SHIPPED", "DELIVERED"]) {
      const result = await sellerOrders.updateSellerOrderStatus(pads.seller_id, portion.id, status);
      assert.equal(result.status, status);
      const customerOrder = await orders.getCustomerOrder(customer.id, order.id);
      assert.equal(customerOrder.seller_orders[0].status, status);
    }

    const repeated = await sellerOrders.updateSellerOrderStatus(pads.seller_id, portion.id, "DELIVERED");
    assert.equal(repeated.status, "DELIVERED");
    await assert.rejects(
      sellerOrders.updateSellerOrderStatus(null, portion.id, "CANCELLED"),
      { statusCode: 409, code: "INVALID_STATUS_TRANSITION" },
    );
  });

  test("concurrent seller and admin cancellations restore stock once and leave other portions alone", async () => {
    const originalPads = await stockOf(pads.id);
    const originalCalipers = await stockOf(caliper.id);
    const order = await placeOrder(
      { product_id: pads.id, quantity: 2 },
      { product_id: caliper.id, quantity: 1 },
    );
    const [portion] = order.seller_orders;
    await sellerOrders.updateSellerOrderStatus(pads.seller_id, portion.id, "CONFIRMED");
    const results = await Promise.all([
      sellerOrders.updateSellerOrderStatus(pads.seller_id, portion.id, "CANCELLED"),
      sellerOrders.updateSellerOrderStatus(null, portion.id, "CANCELLED"),
    ]);

    assert.deepEqual(results.map(value => value.status), ["CANCELLED", "CANCELLED"]);
    assert.equal(await stockOf(pads.id), originalPads);
    assert.equal(await stockOf(caliper.id), originalCalipers - 1);
    const customerOrder = await orders.getCustomerOrder(customer.id, order.id);
    assert.deepEqual(customerOrder.seller_orders.map(value => value.status), ["CANCELLED", "PENDING"]);
    assert.equal(customerOrder.total_amount, order.total_amount);
    assert.equal(customerOrder.payable_amount, order.seller_orders[1].subtotal);
    assert.equal(customerOrder.seller_orders[0].items[0].unit_price, pads.price);
  });

  test("a failed stock restoration rolls back the whole cancellation", async () => {
    const order = await placeOrder(
      { product_id: pads.id, quantity: 1 },
      { product_id: airFilter.id, quantity: 1 },
    );
    const [portion] = order.seller_orders;
    const padsStock = await stockOf(pads.id);
    await db("products").where("id", airFilter.id).update({ stock: 2_147_483_647 });

    await assert.rejects(
      sellerOrders.updateSellerOrderStatus(pads.seller_id, portion.id, "CANCELLED"),
      { statusCode: 409, code: "STOCK_LIMIT_EXCEEDED" },
    );
    assert.equal(await stockOf(pads.id), padsStock);
    assert.equal((await sellerOrders.getSellerOrder(pads.seller_id, portion.id)).status, "PENDING");
  });
});
