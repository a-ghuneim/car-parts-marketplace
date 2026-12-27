// Customer order history against a real PostgreSQL database. Runs only with RUN_DB_TESTS=1 and the
// backend .env connection settings. Each run migrates its own temporary schema and drops it afterwards.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, test } from "node:test";

const runDatabaseTests = process.env.RUN_DB_TESTS === "1";
const schema = `order_history_test_${randomBytes(4).toString("hex")}`;
let db;
let placeOrder;
let getCustomerOrder;
let listCustomerOrders;
let fixtures;
let productCount = 0;

const recipient = {
  recipient_name: "Omar Saleh",
  recipient_phone: "+96170000000",
  shipping_address: "Saida, Lebanon, Main Street, Building 10",
  notes: "Call before delivery.",
};

async function insertUser(role) {
  const [user] = await db("users")
    .insert({ name: `Test ${role}`, email: `${role}-${randomBytes(4).toString("hex")}@example.test`, password_hash: "not-used", role, status: "active" })
    .returning("id");
  return user.id;
}

async function insertSeller(storeName) {
  const userId = await insertUser("seller");
  const [seller] = await db("seller_profiles")
    .insert({ user_id: userId, store_name: storeName, phone: "000", location: "Beirut", approval_status: "approved" })
    .returning("id");
  return seller.id;
}

async function insertProduct(sellerId, price) {
  productCount += 1;
  const [product] = await db("products")
    .insert({
      seller_id: sellerId,
      category_id: fixtures.categoryId,
      name: `History part ${productCount}`,
      description: "Test part",
      condition: "used",
      condition_notes: "Light wear, tested and working.",
      price,
      stock: 100,
      image_url: "/uploads/test.webp",
      status: "active",
    })
    .returning("id");
  return product.id;
}

const orderFor = (customerId, items) => placeOrder(customerId, { ...recipient, items });

describe("customer order history in PostgreSQL", { skip: !runDatabaseTests && "Set RUN_DB_TESTS=1 to run database tests" }, () => {
  before(async () => {
    // Point the app's own connection pool at the temporary schema before it opens any connection.
    process.env.PGOPTIONS = `-c search_path=${schema}`;
    ({ default: db } = await import("../dist/config/database.js"));
    ({ placeOrder, getCustomerOrder, listCustomerOrders } = await import("../dist/services/orders.service.js"));

    await db.raw("CREATE SCHEMA ??", [schema]);
    await db.migrate.latest({ directory: "dist/database/migrations", loadExtensions: [".js"] });

    const [category] = await db("categories").insert({ name: "Brakes" }).returning("id");
    fixtures = { categoryId: category.id };
    fixtures.customerA = await insertUser("customer");
    fixtures.customerB = await insertUser("customer");
    fixtures.customerWithoutOrders = await insertUser("customer");
    fixtures.sellerOne = await insertSeller("Hamra Motor Supply");
    fixtures.sellerTwo = await insertSeller("Saida Salvage");
    fixtures.pads = await insertProduct(fixtures.sellerOne, "45.00");
    fixtures.alternator = await insertProduct(fixtures.sellerTwo, "65.00");

    fixtures.firstOrder = await orderFor(fixtures.customerA, [
      { product_id: fixtures.pads, quantity: 2 },
      { product_id: fixtures.alternator, quantity: 1 },
    ]);
    fixtures.otherCustomersOrder = await orderFor(fixtures.customerB, [{ product_id: fixtures.pads, quantity: 1 }]);
    fixtures.secondOrder = await orderFor(fixtures.customerA, [{ product_id: fixtures.alternator, quantity: 3 }]);
  });

  after(async () => {
    if (!db) return;
    await db.raw("DROP SCHEMA IF EXISTS ?? CASCADE", [schema]);
    await db.destroy();
  });

  test("lists only the customer's own orders, newest first, with each seller's status", async () => {
    const result = await listCustomerOrders(fixtures.customerA, { page: 1, limit: 10 });

    assert.deepEqual(result.meta, { page: 1, limit: 10, total: 2, total_pages: 1 });
    assert.deepEqual(result.data.map(order => order.id), [fixtures.secondOrder.id, fixtures.firstOrder.id]);

    const [, firstOrder] = result.data;
    assert.equal(firstOrder.total_amount, "155.00");
    assert.equal(firstOrder.payable_amount, "155.00");
    assert.equal(firstOrder.payment_method, "COD");
    assert.ok(firstOrder.created_at instanceof Date);
    assert.deepEqual(firstOrder.seller_orders.map(sellerOrder => [
      sellerOrder.seller.store_name,
      sellerOrder.subtotal,
      sellerOrder.status,
      sellerOrder.item_count,
    ]), [
      ["Hamra Motor Supply", "90.00", "PENDING", 2],
      ["Saida Salvage", "65.00", "PENDING", 1],
    ]);
  });

  test("a customer without orders gets an empty page", async () => {
    const result = await listCustomerOrders(fixtures.customerWithoutOrders, { page: 1, limit: 10 });
    assert.deepEqual(result, { success: true, data: [], meta: { page: 1, limit: 10, total: 0, total_pages: 0 } });
  });

  test("pages do not overlap when orders share a creation time", async () => {
    // Orders placed in the same instant must still come back in one fixed order.
    await db("orders").where("customer_id", fixtures.customerA).update({ created_at: new Date("2026-12-16T10:00:00Z") });

    const firstPage = await listCustomerOrders(fixtures.customerA, { page: 1, limit: 1 });
    const secondPage = await listCustomerOrders(fixtures.customerA, { page: 2, limit: 1 });

    assert.deepEqual(firstPage.meta, { page: 1, limit: 1, total: 2, total_pages: 2 });
    assert.deepEqual(
      [...firstPage.data, ...secondPage.data].map(order => order.id),
      [fixtures.secondOrder.id, fixtures.firstOrder.id],
    );
  });

  test("details keep the prices and names from the time of the order", async () => {
    await db("products").where("id", fixtures.pads).update({ price: "99.00", name: "Renamed pads", condition: "new", condition_notes: null });

    const order = await getCustomerOrder(fixtures.customerA, fixtures.firstOrder.id);
    const padsLine = order.seller_orders[0].items[0];

    assert.deepEqual(
      [padsLine.product_name, padsLine.product_condition, padsLine.quantity, padsLine.unit_price, padsLine.line_total],
      [fixtures.firstOrder.seller_orders[0].items[0].product_name, "USED", 2, "45.00", "90.00"],
    );
    assert.equal(order.recipient_name, recipient.recipient_name);
    assert.equal(order.shipping_address, recipient.shipping_address);
    assert.equal(order.notes, recipient.notes);
  });

  test("a cancelled seller order stays listed but is no longer payable", async () => {
    const cancelledSellerOrderId = fixtures.firstOrder.seller_orders[1].id;
    await db("seller_orders").where("id", cancelledSellerOrderId).update({ status: "cancelled" });

    const order = await getCustomerOrder(fixtures.customerA, fixtures.firstOrder.id);
    const summary = (await listCustomerOrders(fixtures.customerA, { page: 1, limit: 10 })).data
      .find(listedOrder => listedOrder.id === fixtures.firstOrder.id);

    assert.deepEqual(order.seller_orders.map(sellerOrder => sellerOrder.status), ["PENDING", "CANCELLED"]);
    assert.deepEqual([order.total_amount, order.payable_amount], ["155.00", "90.00"]);
    assert.deepEqual([summary.total_amount, summary.payable_amount], ["155.00", "90.00"]);
  });

  test("another customer's order is not found", async () => {
    await assert.rejects(getCustomerOrder(fixtures.customerA, fixtures.otherCustomersOrder.id), error => {
      assert.equal(error.statusCode, 404);
      return true;
    });
    await assert.rejects(getCustomerOrder(fixtures.customerA, 2_147_483_647), error => {
      assert.equal(error.statusCode, 404);
      return true;
    });
  });
});
