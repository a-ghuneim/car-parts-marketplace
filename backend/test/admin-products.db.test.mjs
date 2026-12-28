import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import db from "../dist/config/database.js";
import {
  getAdminProduct,
  getPublicProduct,
  listAdminProducts,
  listPublicProducts,
  removeAdminProduct,
  updateProduct,
} from "../dist/services/products.service.js";

test("admin removal hides a listing without deleting it or allowing seller restore", {
  skip: process.env.RUN_DB_TESTS !== "1" && "Set RUN_DB_TESTS=1 to run PostgreSQL product tests",
}, async () => {
  const seller = await db("seller_profiles as s")
    .join("users as u", "u.id", "s.user_id")
    .where({
      "s.approval_status": "approved",
      "u.status": "active",
      "u.role": "seller",
    })
    .first("s.id");
  const category = await db("categories").where({ is_active: true }).first("id");
  assert.ok(seller, "An active approved seller is required for this database test");
  assert.ok(category, "An active category is required for this database test");

  const partNumber = `ADMIN-REMOVE-${randomUUID()}`;
  const [product] = await db("products")
    .insert({
      seller_id: seller.id,
      category_id: category.id,
      name: "Admin removal integration test",
      description: "Temporary database test product.",
      part_number: partNumber,
      condition: "new",
      price: "1.00",
      stock: 1,
      image_url: "/favicon.svg",
    })
    .returning("id");

  try {
    const adminList = await listAdminProducts({ search: partNumber, page: 1, limit: 10 });
    assert.deepEqual(adminList.data.map(item => item.id), [product.id]);
    assert.equal((await getPublicProduct(product.id)).id, product.id);

    const removedProduct = await removeAdminProduct(product.id);
    assert.equal(removedProduct.status, "REMOVED");

    const storedProduct = await db("products").where({ id: product.id }).first("id", "status");
    assert.deepEqual(storedProduct, { id: product.id, status: "removed" });
    assert.equal((await getAdminProduct(product.id)).status, "REMOVED");
    assert.equal(
      (await listPublicProducts({ search: partNumber, page: 1, limit: 10, sort: "newest" })).meta.total,
      0,
    );
    await assert.rejects(
      getPublicProduct(product.id),
      error => error.statusCode === 404,
    );
    await assert.rejects(
      updateProduct(seller.id, product.id, { status: "ACTIVE" }),
      error => error.statusCode === 404,
    );
  } finally {
    await db("products").where({ id: product.id }).del();
  }
});
