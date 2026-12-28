import assert from "node:assert/strict";
import test from "node:test";
import {
  adminProductFilters,
  removeAdminProductSchema,
} from "../dist/validators/admin-products.validator.js";

test("admin product filters accept listing and seller filters with pagination", () => {
  const result = adminProductFilters.safeParse({
    search: "brakes",
    seller_id: "12",
    status: "ARCHIVED",
    condition: "USED",
    page: "2",
    limit: "25",
  });

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.seller_id, 12);
    assert.equal(result.data.page, 2);
    assert.equal(result.data.limit, 25);
  }
});

test("admin product status changes only allow removal", () => {
  assert.deepEqual(removeAdminProductSchema.parse({ status: "REMOVED" }), { status: "REMOVED" });
  assert.equal(removeAdminProductSchema.safeParse({ status: "ACTIVE" }).success, false);
  assert.equal(removeAdminProductSchema.safeParse({ status: "ARCHIVED" }).success, false);
  assert.equal(removeAdminProductSchema.safeParse({ status: "REMOVED", seller_id: 12 }).success, false);
});
