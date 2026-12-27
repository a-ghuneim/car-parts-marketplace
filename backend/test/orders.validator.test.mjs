import assert from "node:assert/strict";
import test from "node:test";
import { CheckoutConflictError } from "../dist/errors/AppError.js";
import { errorHandler } from "../dist/middleware/error.middleware.js";
import { createOrderSchema } from "../dist/validators/orders.validator.js";

const order = {
  items: [
    { product_id: 5, quantity: 2, expected_unit_price: "45.00" },
    { product_id: 12, quantity: 1 },
  ],
  recipient_name: "  Omar Saleh  ",
  recipient_phone: "+96170000000",
  shipping_address: "Saida, Lebanon, Main Street, Building 10",
  notes: "Call before delivery.",
};

function issuesFor(input) {
  const result = createOrderSchema.safeParse(input);
  assert.equal(result.success, false, "expected the order to be rejected");
  return result.error.issues;
}

test("checkout accepts a valid order and trims recipient details", () => {
  const parsed = createOrderSchema.parse(order);
  assert.equal(parsed.recipient_name, "Omar Saleh");
  assert.deepEqual(parsed.items, order.items);
});

test("checkout stores blank or missing notes as null", () => {
  assert.equal(createOrderSchema.parse({ ...order, notes: "   " }).notes, null);
  const { notes: _notes, ...withoutNotes } = order;
  assert.equal(createOrderSchema.parse(withoutNotes).notes, null);
});

test("checkout rejects duplicate product IDs instead of guessing a quantity", () => {
  const issues = issuesFor({
    ...order,
    items: [{ product_id: 5, quantity: 1 }, { product_id: 5, quantity: 2 }],
  });
  assert.ok(issues.some(issue => issue.path[0] === "items" && /once/.test(issue.message)));
});

test("checkout rejects missing, zero, negative and fractional quantities", () => {
  for (const quantity of [undefined, 0, -1, 1.5, "2", 2_147_483_648]) {
    issuesFor({ ...order, items: [{ product_id: 5, quantity }] });
  }
});

test("checkout rejects an empty order and invalid product IDs", () => {
  issuesFor({ ...order, items: [] });
  for (const productId of [0, -3, 1.2, "5", 2_147_483_648]) {
    issuesFor({ ...order, items: [{ product_id: productId, quantity: 1 }] });
  }
});

test("checkout rejects invalid expected prices", () => {
  for (const price of ["0", "0.00", "-1.00", "45.001", "abc", 45, "123456789.00"]) {
    issuesFor({ ...order, items: [{ product_id: 5, quantity: 1, expected_unit_price: price }] });
  }
});

test("checkout rejects fields the server must control", () => {
  issuesFor({ ...order, total_amount: "1.00" });
  issuesFor({ ...order, customer_id: 3 });
  issuesFor({ ...order, payment_method: "card" });
  issuesFor({ ...order, items: [{ product_id: 5, quantity: 1, unit_price: "0.01" }] });
});

test("checkout requires recipient details within their column limits", () => {
  issuesFor({ ...order, recipient_name: "   " });
  issuesFor({ ...order, recipient_name: "x".repeat(101) });
  issuesFor({ ...order, recipient_phone: "1".repeat(21) });
  issuesFor({ ...order, shipping_address: "" });
  issuesFor({ ...order, shipping_address: "Main\0Street" });
});

test("checkout conflicts keep their structured details in the error response", () => {
  const conflict = { items: [{ product_id: 5, requested_quantity: 2, available_stock: 1 }] };
  const error = new CheckoutConflictError("INSUFFICIENT_STOCK", "Some products do not have enough stock.", conflict);
  const response = {
    headersSent: false,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  errorHandler(error, {}, response, () => {});

  assert.equal(response.statusCode, 409);
  assert.deepEqual(response.body, {
    success: false,
    error: { code: "INSUFFICIENT_STOCK", message: "Some products do not have enough stock.", details: conflict },
  });
});
