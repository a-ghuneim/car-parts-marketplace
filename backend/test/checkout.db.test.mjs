// Checkout against a real PostgreSQL database. Runs only with RUN_DB_TESTS=1 and the backend .env
// connection settings. Each run migrates its own temporary schema and drops it afterwards.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, test } from "node:test";

const runDatabaseTests = process.env.RUN_DB_TESTS === "1";
const schema = `checkout_test_${randomBytes(4).toString("hex")}`;
let db;
let placeOrder;
let getCustomerOrder;
let fixtures;
let productCount = 0;

const recipient = {
  recipient_name: "Omar Saleh",
  recipient_phone: "+96170000000",
  shipping_address: "Saida, Lebanon, Main Street, Building 10",
  notes: null,
};

async function insertUser(role, status = "active") {
  const [user] = await db("users")
    .insert({ name: `Test ${role}`, email: `${role}-${randomBytes(4).toString("hex")}@example.test`, password_hash: "not-used", role, status })
    .returning("id");
  return user.id;
}

async function insertSeller(storeName) {
  const userId = await insertUser("seller");
  const [seller] = await db("seller_profiles")
    .insert({ user_id: userId, store_name: storeName, phone: "000", location: "Beirut", approval_status: "approved" })
    .returning("id");
  return { id: seller.id, userId };
}

async function insertProduct({ seller = fixtures.sellerOne, categoryId = fixtures.categoryId, price, stock, status = "active" }) {
  productCount += 1;
  const [product] = await db("products")
    .insert({
      seller_id: seller.id,
      category_id: categoryId,
      name: `Test part ${productCount}`,
      description: "Test part",
      condition: "new",
      price,
      stock,
      image_url: "/uploads/test.webp",
      status,
    })
    .returning("id");
  return product.id;
}

const stockOf = async productId => (await db("products").where({ id: productId }).first("stock")).stock;
const orderLinesFor = async productId => Number((await db("order_items").where({ product_id: productId }).count({ count: "*" }))[0].count);

async function assertConflict(promise, code) {
  await assert.rejects(promise, error => {
    assert.equal(error.statusCode, 409);
    assert.equal(error.code, code);
    return true;
  });
}

describe("checkout in PostgreSQL", { skip: !runDatabaseTests && "Set RUN_DB_TESTS=1 to run database tests" }, () => {
  before(async () => {
    // Point the app's own connection pool at the temporary schema before it opens any connection.
    process.env.PGOPTIONS = `-c search_path=${schema}`;
    ({ default: db } = await import("../dist/config/database.js"));
    ({ placeOrder, getCustomerOrder } = await import("../dist/services/orders.service.js"));

    await db.raw("CREATE SCHEMA ??", [schema]);
    await db.migrate.latest({ directory: "dist/database/migrations", loadExtensions: [".js"] });

    const [category] = await db("categories").insert({ name: "Brakes" }).returning("id");
    fixtures = {
      customerA: await insertUser("customer"),
      customerB: await insertUser("customer"),
      sellerOne: await insertSeller("Hamra Motor Supply"),
      sellerTwo: await insertSeller("Saida Salvage"),
      categoryId: category.id,
    };
  });

  after(async () => {
    if (!db) return;
    await db.raw("DROP SCHEMA IF EXISTS ?? CASCADE", [schema]);
    await db.destroy();
  });

  test("places a multi-seller order with database prices, exact totals and snapshots", async () => {
    const pads = await insertProduct({ price: "19.99", stock: 5 });
    const clips = await insertProduct({ price: "0.10", stock: 10 });
    const alternator = await insertProduct({ seller: fixtures.sellerTwo, price: "1234.56", stock: 2 });

    const order = await placeOrder(fixtures.customerA, {
      ...recipient,
      items: [
        { product_id: alternator, quantity: 2, expected_unit_price: "1234.56" },
        { product_id: pads, quantity: 3, expected_unit_price: "19.99" },
        { product_id: clips, quantity: 3 },
      ],
    });

    assert.equal(order.customer_id, fixtures.customerA);
    assert.equal(order.payment_method, "COD");
    assert.equal(order.total_amount, "2529.39");
    assert.equal(order.payable_amount, "2529.39");
    assert.deepEqual(order.seller_orders.map(sellerOrder => [sellerOrder.seller.id, sellerOrder.subtotal, sellerOrder.status]), [
      [fixtures.sellerOne.id, "60.27", "PENDING"],
      [fixtures.sellerTwo.id, "2469.12", "PENDING"],
    ]);
    assert.deepEqual(order.seller_orders[0].items.map(item => [item.product_id, item.quantity, item.unit_price, item.line_total]), [
      [pads, 3, "19.99", "59.97"],
      [clips, 3, "0.10", "0.30"],
    ]);
    assert.deepEqual([await stockOf(pads), await stockOf(clips), await stockOf(alternator)], [2, 7, 0]);

    // Later edits to the listing must not change the order history.
    await db("products").where({ id: pads }).update({ name: "Renamed part", price: "99.00", condition: "used", condition_notes: "Worn" });
    const savedOrder = await getCustomerOrder(fixtures.customerA, order.id);
    assert.deepEqual(
      [savedOrder.seller_orders[0].items[0].product_name, savedOrder.seller_orders[0].items[0].unit_price, savedOrder.seller_orders[0].items[0].product_condition],
      [order.seller_orders[0].items[0].product_name, "19.99", "NEW"],
    );
  });

  test("only one of two simultaneous checkouts gets the last unit", async () => {
    for (let round = 0; round < 5; round += 1) {
      const lastUnit = await insertProduct({ price: "45.00", stock: 1 });
      const item = { product_id: lastUnit, quantity: 1, expected_unit_price: "45.00" };

      const results = await Promise.allSettled([
        placeOrder(fixtures.customerA, { ...recipient, items: [item] }),
        placeOrder(fixtures.customerB, { ...recipient, items: [item] }),
      ]);

      const successes = results.filter(result => result.status === "fulfilled");
      const failures = results.filter(result => result.status === "rejected");
      assert.equal(successes.length, 1, `round ${round}: exactly one checkout succeeds`);
      assert.equal(failures[0].reason.code, "INSUFFICIENT_STOCK");
      assert.deepEqual(failures[0].reason.conflict.items, [{ product_id: lastUnit, requested_quantity: 1, available_stock: 0 }]);
      assert.equal(await stockOf(lastUnit), 0);
      assert.equal(await orderLinesFor(lastUnit), 1);
    }
  });

  test("checkouts that list the same products in opposite orders do not deadlock", async () => {
    const first = await insertProduct({ price: "10.00", stock: 1 });
    const second = await insertProduct({ price: "20.00", stock: 1 });

    const results = await Promise.allSettled([
      placeOrder(fixtures.customerA, { ...recipient, items: [{ product_id: first, quantity: 1 }, { product_id: second, quantity: 1 }] }),
      placeOrder(fixtures.customerB, { ...recipient, items: [{ product_id: second, quantity: 1 }, { product_id: first, quantity: 1 }] }),
    ]);

    assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
    assert.equal(results.find(result => result.status === "rejected").reason.code, "INSUFFICIENT_STOCK");
    assert.deepEqual([await stockOf(first), await stockOf(second)], [0, 0]);
  });

  test("a changed price returns the current total and writes nothing", async () => {
    const changed = await insertProduct({ price: "50.00", stock: 4 });
    const unchanged = await insertProduct({ price: "65.00", stock: 4 });

    const attempt = placeOrder(fixtures.customerA, {
      ...recipient,
      items: [
        { product_id: changed, quantity: 2, expected_unit_price: "45.00" },
        { product_id: unchanged, quantity: 1, expected_unit_price: "65.00" },
      ],
    });
    await assert.rejects(attempt, error => {
      assert.equal(error.code, "PRICE_CHANGED");
      assert.deepEqual(error.conflict, {
        items: [
          { product_id: changed, quantity: 2, expected_unit_price: "45.00", current_unit_price: "50.00", line_total: "100.00" },
          { product_id: unchanged, quantity: 1, expected_unit_price: "65.00", current_unit_price: "65.00", line_total: "65.00" },
        ],
        total_amount: "165.00",
      });
      return true;
    });
    assert.deepEqual([await stockOf(changed), await stockOf(unchanged)], [4, 4]);
    assert.equal(await orderLinesFor(changed) + await orderLinesFor(unchanged), 0);
  });

  test("short stock on one line rolls back every line", async () => {
    const available = await insertProduct({ price: "12.00", stock: 5 });
    const short = await insertProduct({ price: "30.00", stock: 1 });

    await assertConflict(placeOrder(fixtures.customerA, {
      ...recipient,
      items: [{ product_id: available, quantity: 2 }, { product_id: short, quantity: 2 }],
    }), "INSUFFICIENT_STOCK");
    assert.deepEqual([await stockOf(available), await stockOf(short)], [5, 1]);
    assert.equal(await orderLinesFor(available), 0);
  });

  test("a database failure after stock is deducted rolls the stock back", async () => {
    const product = await insertProduct({ price: "8.00", stock: 3 });

    // Skips the request validator on purpose: recipient_name is VARCHAR(100), so the order insert
    // fails after the stock update has already run inside the transaction.
    await assert.rejects(placeOrder(fixtures.customerA, {
      ...recipient,
      recipient_name: "x".repeat(101),
      items: [{ product_id: product, quantity: 2 }],
    }));
    assert.equal(await stockOf(product), 3);
    assert.equal(await orderLinesFor(product), 0);
  });

  test("unavailable listings, sellers and categories are rejected with a reason", async () => {
    const archived = await insertProduct({ price: "5.00", stock: 5, status: "archived" });
    const suspendedSeller = await insertSeller("Suspended Store");
    const fromSuspendedSeller = await insertProduct({ seller: suspendedSeller, price: "5.00", stock: 5 });
    await db("users").where({ id: suspendedSeller.userId }).update({ status: "suspended" });
    const [archivedCategory] = await db("categories").insert({ name: "Archived category", is_active: false }).returning("id");
    const inArchivedCategory = await insertProduct({ categoryId: archivedCategory.id, price: "5.00", stock: 5 });
    const available = await insertProduct({ price: "5.00", stock: 5 });

    await assert.rejects(placeOrder(fixtures.customerA, {
      ...recipient,
      items: [
        { product_id: available, quantity: 1 },
        { product_id: archived, quantity: 1 },
        { product_id: fromSuspendedSeller, quantity: 1 },
        { product_id: inArchivedCategory, quantity: 1 },
        { product_id: 2_000_000_000, quantity: 1 },
      ],
    }), error => {
      assert.equal(error.code, "PRODUCT_UNAVAILABLE");
      assert.deepEqual(error.conflict.items, [
        { product_id: archived, reason: "INACTIVE_LISTING" },
        { product_id: fromSuspendedSeller, reason: "INELIGIBLE_SELLER_OR_CATEGORY" },
        { product_id: inArchivedCategory, reason: "INELIGIBLE_SELLER_OR_CATEGORY" },
        { product_id: 2_000_000_000, reason: "NOT_FOUND" },
      ]);
      return true;
    });
    assert.equal(await stockOf(available), 5);
  });

  test("a suspended customer cannot place an order", async () => {
    const suspendedCustomer = await insertUser("customer", "suspended");
    const product = await insertProduct({ price: "5.00", stock: 5 });

    await assert.rejects(
      placeOrder(suspendedCustomer, { ...recipient, items: [{ product_id: product, quantity: 1 }] }),
      error => error.statusCode === 403,
    );
    assert.equal(await stockOf(product), 5);
  });

  test("checkout waits for an uncommitted seller suspension and then respects it", async () => {
    const seller = await insertSeller("Busy Store");
    const product = await insertProduct({ seller, price: "15.00", stock: 5 });

    // An admin suspends the seller in a transaction that has not committed yet.
    const adminTransaction = await db.transaction();
    await adminTransaction("users").where({ id: seller.userId }).update({ status: "suspended" });

    let isSettled = false;
    const order = placeOrder(fixtures.customerA, { ...recipient, items: [{ product_id: product, quantity: 1 }] })
      .finally(() => { isSettled = true; });
    await new Promise(resolve => setTimeout(resolve, 300));
    assert.equal(isSettled, false, "checkout waits on the seller row instead of reading stale eligibility");

    await adminTransaction.commit();
    await assertConflict(order, "PRODUCT_UNAVAILABLE");
    assert.equal(await stockOf(product), 5);
  });
});
