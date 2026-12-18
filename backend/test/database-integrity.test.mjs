import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import knex from "knex";

// Run on a local migrated server with RUN_DB_TESTS=1 and npm test.
test("marketplace integrity and lookup indexes", { skip: process.env.RUN_DB_TESTS !== "1" }, async () => {
  const { databaseConfig } = await import("../dist/config/database.js");
  const schema = "integrity_" + randomUUID().replaceAll("-", "");
  const db = knex({ ...databaseConfig, searchPath: [schema] });
  try {
    await db.schema.createSchema(schema);
    await db.migrate.latest({ directory: "./dist/database/migrations", loadExtensions: [".js"] });
    const insert = async (table, row) => (await db(table).insert(row).returning("id"))[0].id;
    const rejected = (query, code = "23514") => assert.rejects(query, { code });
    const user = { name: "Seller", email: "seller@example.test", password_hash: "test" };
    const uid = await insert("users", user);
    await rejected(db("users").insert(user), "23505");
    for (const fields of [{ email: "UPPER@example.test" }, { email: "\tx@example.test " }, { role: "owner" }, { status: "deleted" }]) {
      await rejected(db("users").where({ id: uid }).update(fields));
    }
    const seller = await insert("seller_profiles", { user_id: uid, store_name: "Store", phone: "123", location: "City" });
    const make = await insert("car_makes", { name: "Make" });
    const modelRow = { make_id: make, name: "Model" };
    const model = await insert("car_models", modelRow);
    await rejected(db("car_models").insert(modelRow), "23505");
    const category = await insert("categories", { name: "Parts" });
    const product = { seller_id: seller, category_id: category, name: "Brake", description: "Part", condition: "new", image_url: "/part.jpg", price: 1, stock: 0 };
    const pid = await insert("products", product);
    for (const fields of [{ price: 0 }, { price: -1 }, { price: "NaN" }, { stock: -1 }, { condition: "broken" }, { condition: "used" }, { condition: "used", condition_notes: "\t\n" }, { image_url: " " }, { status: "sold" }]) {
      await rejected(db("products").where({ id: pid }).update(fields));
    }
    await rejected(db("products").insert({ ...product, category_id: -1 }), "23503");
    const fit = { product_id: pid, car_model_id: model, year_from: 1900, year_to: 32767 };
    await insert("product_compatibilities", fit);
    await rejected(db("product_compatibilities").insert(fit), "23505");
    for (const years of [{ year_from: 1899 }, { year_to: 1899 }]) {
      await rejected(db("product_compatibilities").insert({ ...fit, ...years }));
    }
    const order = await insert("orders", { customer_id: uid, recipient_name: "Recipient", recipient_phone: "123", shipping_address: "City", total_amount: 1 });
    const portion = { order_id: order, seller_id: seller, subtotal: 1 };
    const sid = await insert("seller_orders", portion);
    await rejected(db("seller_orders").insert(portion), "23505");
    await rejected(db("seller_orders").where({ id: sid }).update({ status: "lost" }));
    const item = { seller_order_id: sid, product_id: pid, product_name: "Brake", product_condition: "new", quantity: 1, unit_price: 1 };
    const iid = await insert("order_items", item);
    await rejected(db("order_items").insert(item), "23505");
    for (const [table, id, column] of [["orders", order, "total_amount"], ["seller_orders", sid, "subtotal"], ["order_items", iid, "unit_price"]]) {
      for (const value of [0, "NaN"]) await rejected(db(table).where({ id }).update({ [column]: value }));
    }
    await rejected(db("orders").where({ id: order }).del(), "23503");
    const indexes = await db("pg_catalog.pg_indexes").where({ schemaname: schema }).select("tablename", "indexdef");
    for (const [table, keys] of Object.entries({
      products: ["seller_id", "category_id", "part_number", "condition", "status", "price"],
      product_compatibilities: ["car_model_id, year_from, year_to", "product_id, car_model_id, year_from, year_to"],
      orders: ["customer_id"],
      seller_orders: ["seller_id, status", "order_id, seller_id"],
      order_items: ["product_id", "seller_order_id, product_id"],
    })) {
      for (const key of keys) assert.ok(indexes.some(i => i.tablename === table && i.indexdef.endsWith(`(${key})`)), `${table} (${key})`);
    }
  } finally {
    try {
      await db.raw("DROP SCHEMA IF EXISTS ?? CASCADE", [schema]);
    } finally {
      await db.destroy();
    }
  }
});
