import { z } from "zod";
import { databaseIdSchema, paginationSchema } from "./common.validator.js";

// PostgreSQL text columns cannot store the null character, so reject it with a clear message.
const withoutNullCharacters = (text: string) => !text.includes("\0");

function requiredText(maxLength: number) {
  return z.string()
    .trim()
    .min(1, "Required")
    .max(maxLength, `Use at most ${maxLength} characters`)
    .refine(withoutNullCharacters, "Contains a character that is not allowed");
}

const unitPrice = z.string()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, "Use a price such as 45.00")
  .refine(price => Number(price) > 0, "Price must be greater than zero");

const orderItem = z.strictObject({
  product_id: databaseIdSchema,
  quantity: z.number().int("Quantity must be a whole number").positive("Quantity must be at least 1").max(2_147_483_647),
  // The price the customer last saw; used only to detect a change, never as the price charged.
  expected_unit_price: unitPrice.optional(),
});

export const createOrderSchema = z.strictObject({
  items: z.array(orderItem).min(1, "Add at least one product").max(100, "Order at most 100 different products"),
  recipient_name: requiredText(100),
  recipient_phone: requiredText(20),
  shipping_address: requiredText(2000),
  notes: z.string()
    .trim()
    .max(2000, "Use at most 2000 characters")
    .refine(withoutNullCharacters, "Contains a character that is not allowed")
    .nullish()
    .transform(notes => notes || null),
}).refine(order => new Set(order.items.map(item => item.product_id)).size === order.items.length, {
  message: "List each product once and combine its quantities",
  path: ["items"],
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderItemInput = CreateOrderInput["items"][number];

export const orderListQuerySchema = paginationSchema;

const sellerOrderStatus = z.enum(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]);

export const orderStatusFiltersSchema = paginationSchema.extend({
  status: sellerOrderStatus.optional(),
});

export const updateSellerOrderStatusSchema = z.strictObject({ status: sellerOrderStatus });

export type OrderStatusFilters = z.infer<typeof orderStatusFiltersSchema>;
export type SellerOrderStatus = z.infer<typeof sellerOrderStatus>;
