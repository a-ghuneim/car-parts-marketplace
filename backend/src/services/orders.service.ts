import type { Knex } from "knex";
import db from "../config/database.js";
import { AppError, CheckoutConflictError } from "../errors/AppError.js";
import type { PaginationInput } from "../validators/common.validator.js";
import type { CreateOrderInput, OrderItemInput, OrderStatusFilters } from "../validators/orders.validator.js";
import { listPage } from "./pagination.service.js";

// orders.total_amount and seller_orders.subtotal are NUMERIC(12, 2): at most 9,999,999,999.99.
const maxOrderAmountCents = 999_999_999_999n;

const paymentMethodLabels: Record<string, string> = { cash_on_delivery: "COD" };

interface LockedProduct {
  id: number;
  seller_id: number;
  category_id: number;
  name: string;
  condition: string;
  price: string;
  stock: number;
  status: string;
}

/** One requested item with the locked product and its price in exact cents. */
interface PricedLine {
  item: OrderItemInput;
  product: LockedProduct;
  unitCents: bigint;
  lineCents: bigint;
}

/** Converts a NUMERIC string from PostgreSQL or the client, such as "45.00", to exact cents. */
export function toCents(amount: string): bigint {
  const [whole, fraction = ""] = amount.split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0").slice(0, 2));
}

/** Formats exact cents as the API's two-decimal money string, such as "155.00". */
export function formatCents(cents: bigint): string {
  const whole = cents / 100n;
  const fraction = (cents % 100n).toString().padStart(2, "0");
  return `${whole}.${fraction}`;
}

export function formatPaymentMethod(paymentMethod: string) {
  return paymentMethodLabels[paymentMethod] ?? paymentMethod.toUpperCase();
}

/** What the customer still pays: cancelled seller orders stay in the history but are not paid. */
function payableAmount(sellerOrders: { subtotal: string; status: string }[]) {
  const payableCents = sellerOrders
    .filter(sellerOrder => sellerOrder.status !== "cancelled")
    .reduce((sum, sellerOrder) => sum + toCents(sellerOrder.subtotal), 0n);
  return formatCents(payableCents);
}

async function lockActiveCustomer(transaction: Knex.Transaction, customerId: number) {
  // A shared lock keeps an admin from suspending the customer while the order is placed.
  const customer = await transaction("users")
    .where({ id: customerId, role: "customer", status: "active" })
    .forShare()
    .first("id");
  if (!customer) {
    throw new AppError(403, "An active customer account is required to place orders");
  }
}

async function lockProducts(transaction: Knex.Transaction, productIds: number[]) {
  // Lock in ID order so two checkouts that share products wait for each other instead of deadlocking.
  // Holding these locks until commit is what lets only one buyer take the last unit.
  const products = await transaction<LockedProduct>("products")
    .whereIn("id", productIds)
    .orderBy("id")
    .forUpdate()
    .select("id", "seller_id", "category_id", "name", "condition", "price", "stock", "status");
  return new Map(products.map(product => [product.id, product]));
}

/**
 * Locks the categories and sellers of the products with shared locks. An admin's update of those
 * rows then waits for this order to commit, so the order never uses eligibility that just changed.
 */
async function lockEligibility(transaction: Knex.Transaction, products: LockedProduct[]) {
  const categoryIds = [...new Set(products.map(product => product.category_id))].sort((a, b) => a - b);
  const sellerIds = [...new Set(products.map(product => product.seller_id))].sort((a, b) => a - b);

  const categories = await transaction("categories")
    .whereIn("id", categoryIds)
    .orderBy("id")
    .forShare()
    .select("id", "is_active");
  const sellers = await transaction("seller_profiles as s")
    .join("users as u", "u.id", "s.user_id")
    .whereIn("s.id", sellerIds)
    .orderBy("s.id")
    .forShare()
    .select("s.id", "s.approval_status", "u.status as user_status", "u.role as user_role");

  const activeCategoryIds = new Set(categories.filter(category => category.is_active).map(category => category.id));
  const eligibleSellerIds = new Set(sellers
    .filter(seller => seller.approval_status === "approved"
      && seller.user_status === "active"
      && seller.user_role === "seller")
    .map(seller => seller.id));
  return { activeCategoryIds, eligibleSellerIds };
}

function rejectUnavailableProducts(
  items: OrderItemInput[],
  productsById: Map<number, LockedProduct>,
  eligibility: Awaited<ReturnType<typeof lockEligibility>>,
) {
  const unavailableItems = [];
  for (const item of items) {
    const product = productsById.get(item.product_id);
    if (!product) {
      unavailableItems.push({ product_id: item.product_id, reason: "NOT_FOUND" });
    } else if (product.status !== "active") {
      unavailableItems.push({ product_id: item.product_id, reason: "INACTIVE_LISTING" });
    } else if (!eligibility.activeCategoryIds.has(product.category_id)
      || !eligibility.eligibleSellerIds.has(product.seller_id)) {
      unavailableItems.push({ product_id: item.product_id, reason: "INELIGIBLE_SELLER_OR_CATEGORY" });
    }
  }

  if (unavailableItems.length > 0) {
    throw new CheckoutConflictError(
      "PRODUCT_UNAVAILABLE",
      "Some products are no longer available.",
      { items: unavailableItems },
    );
  }
}

function rejectInsufficientStock(lines: PricedLine[]) {
  const shortItems = lines
    .filter(line => line.item.quantity > line.product.stock)
    .map(line => ({
      product_id: line.product.id,
      requested_quantity: line.item.quantity,
      available_stock: line.product.stock,
    }));

  if (shortItems.length > 0) {
    throw new CheckoutConflictError(
      "INSUFFICIENT_STOCK",
      "Some products do not have enough stock.",
      { items: shortItems },
    );
  }
}

function rejectChangedPrices(lines: PricedLine[], totalCents: bigint) {
  const hasChangedPrice = lines.some(line => line.item.expected_unit_price !== undefined
    && toCents(line.item.expected_unit_price) !== line.unitCents);
  if (!hasChangedPrice) {
    return;
  }

  throw new CheckoutConflictError(
    "PRICE_CHANGED",
    "Some prices changed. Review the updated total before placing your order.",
    {
      items: lines.map(line => ({
        product_id: line.product.id,
        quantity: line.item.quantity,
        expected_unit_price: line.item.expected_unit_price ?? null,
        current_unit_price: line.product.price,
        line_total: formatCents(line.lineCents),
      })),
      total_amount: formatCents(totalCents),
    },
  );
}

async function deductStock(transaction: Knex.Transaction, lines: PricedLine[]) {
  for (const line of lines) {
    // The row is locked and its stock was checked, so this always matches. The condition still
    // guarantees stock never goes negative if that check is ever changed.
    const updatedRows = await transaction("products")
      .where("id", line.product.id)
      .andWhere("stock", ">=", line.item.quantity)
      .decrement("stock", line.item.quantity);
    if (updatedRows !== 1) {
      throw new CheckoutConflictError("INSUFFICIENT_STOCK", "Some products do not have enough stock.", {
        items: [{
          product_id: line.product.id,
          requested_quantity: line.item.quantity,
          available_stock: line.product.stock,
        }],
      });
    }
  }
}

async function insertOrder(
  transaction: Knex.Transaction,
  customerId: number,
  input: CreateOrderInput,
  lines: PricedLine[],
  totalCents: bigint,
) {
  const [{ id: orderId }] = await transaction("orders")
    .insert({
      customer_id: customerId,
      recipient_name: input.recipient_name,
      recipient_phone: input.recipient_phone,
      shipping_address: input.shipping_address,
      notes: input.notes,
      total_amount: formatCents(totalCents),
      payment_method: "cash_on_delivery",
    })
    .returning("id");

  const linesBySeller = new Map<number, PricedLine[]>();
  for (const line of lines) {
    const sellerLines = linesBySeller.get(line.product.seller_id) ?? [];
    sellerLines.push(line);
    linesBySeller.set(line.product.seller_id, sellerLines);
  }

  const sellerGroups = [...linesBySeller.entries()].sort(([firstId], [secondId]) => firstId - secondId);
  for (const [sellerId, sellerLines] of sellerGroups) {
    const subtotalCents = sellerLines.reduce((sum, line) => sum + line.lineCents, 0n);
    const [{ id: sellerOrderId }] = await transaction("seller_orders")
      .insert({ order_id: orderId, seller_id: sellerId, subtotal: formatCents(subtotalCents), status: "pending" })
      .returning("id");

    // Snapshot the product as it is now, so later edits never change this order's history.
    await transaction("order_items").insert(sellerLines.map(line => ({
      seller_order_id: sellerOrderId,
      product_id: line.product.id,
      product_name: line.product.name,
      product_condition: line.product.condition,
      quantity: line.item.quantity,
      unit_price: line.product.price,
    })));
  }

  return orderId as number;
}

/**
 * Places a cash-on-delivery order in one transaction. Prices and totals come from the database;
 * any unavailable product, short stock or changed price rolls everything back with a 409.
 */
export async function placeOrder(customerId: number, input: CreateOrderInput) {
  const items = [...input.items].sort((first, second) => first.product_id - second.product_id);

  return db.transaction(async transaction => {
    await lockActiveCustomer(transaction, customerId);
    const productsById = await lockProducts(transaction, items.map(item => item.product_id));
    const eligibility = await lockEligibility(transaction, [...productsById.values()]);
    rejectUnavailableProducts(items, productsById, eligibility);

    const lines: PricedLine[] = items.map(item => {
      const product = productsById.get(item.product_id)!;
      const unitCents = toCents(product.price);
      return { item, product, unitCents, lineCents: unitCents * BigInt(item.quantity) };
    });
    const totalCents = lines.reduce((sum, line) => sum + line.lineCents, 0n);

    rejectInsufficientStock(lines);
    rejectChangedPrices(lines, totalCents);
    if (totalCents > maxOrderAmountCents) {
      throw new AppError(400, "This order total is too large. Split it into smaller orders.", {
        items: ["Order total exceeds 9,999,999,999.99"],
      });
    }

    await deductStock(transaction, lines);
    const orderId = await insertOrder(transaction, customerId, input, lines, totalCents);
    return getCustomerOrder(customerId, orderId, transaction);
  });
}

interface SellerOrderRow {
  id: number;
  seller_id: number;
  store_name: string;
  subtotal: string;
  status: string;
}

function formatSellerOrder(sellerOrder: SellerOrderRow) {
  return {
    id: sellerOrder.id,
    seller: { id: sellerOrder.seller_id, store_name: sellerOrder.store_name },
    subtotal: sellerOrder.subtotal,
    status: sellerOrder.status.toUpperCase(),
  };
}

interface OrderItemRow {
  id: number;
  seller_order_id: number;
  product_id: number;
  product_name: string;
  product_condition: string;
  quantity: number;
  unit_price: string;
}

export function orderItemsQuery(connection: Knex) {
  return connection<OrderItemRow>("order_items")
    .orderBy("id")
    .select("id", "seller_order_id", "product_id", "product_name", "product_condition", "quantity", "unit_price");
}

export function formatOrderItem(item: OrderItemRow) {
  return {
    id: item.id,
    product_id: item.product_id,
    product_name: item.product_name,
    product_condition: item.product_condition.toUpperCase(),
    quantity: item.quantity,
    unit_price: item.unit_price,
    line_total: formatCents(toCents(item.unit_price) * BigInt(item.quantity)),
  };
}

interface OrderDetailRow {
  id: number;
  customer_id: number;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  notes: string | null;
  payment_method: string;
  total_amount: string;
  created_at: Date;
}

function orderDetailsQuery(connection: Knex) {
  return connection("orders as o").select(
    "o.id", "o.customer_id", "o.recipient_name", "o.recipient_phone", "o.shipping_address",
    "o.notes", "o.payment_method", "o.total_amount", "o.created_at",
  );
}

async function formatOrderDetails(order: OrderDetailRow, connection: Knex) {
  const sellerOrders = await connection("seller_orders as so")
    .join("seller_profiles as s", "s.id", "so.seller_id")
    .where("so.order_id", order.id)
    .orderBy("so.id")
    .select("so.id", "so.seller_id", "s.store_name", "so.subtotal", "so.status");
  const items = await orderItemsQuery(connection)
    .whereIn("seller_order_id", sellerOrders.map(sellerOrder => sellerOrder.id));

  return {
    ...order,
    payment_method: formatPaymentMethod(order.payment_method),
    payable_amount: payableAmount(sellerOrders),
    seller_orders: sellerOrders.map(sellerOrder => ({
      ...formatSellerOrder(sellerOrder),
      items: items
        .filter(item => item.seller_order_id === sellerOrder.id)
        .map(formatOrderItem),
    })),
  };
}

export async function getCustomerOrder(customerId: number, orderId: number, connection: Knex = db) {
  const order = await orderDetailsQuery(connection)
    .where({ "o.id": orderId, "o.customer_id": customerId })
    .first();
  if (!order) {
    throw new AppError(404, "Order not found");
  }
  return formatOrderDetails(order, connection);
}

export async function getAdminOrder(orderId: number) {
  const order = await orderDetailsQuery(db)
    .join("users as u", "u.id", "o.customer_id")
    .where("o.id", orderId)
    .first("u.name as customer_name");
  if (!order) {
    throw new AppError(404, "Order not found");
  }
  const { customer_name, ...orderDetails } = order;
  const details = await formatOrderDetails(orderDetails, db);
  return { ...details, customer: { id: details.customer_id, name: customer_name } };
}

interface OrderSummaryRow {
  id: number;
  created_at: Date;
  total_amount: string;
  payment_method: string;
  customer?: { id: number; name: string };
}

function orderSummaryQuery() {
  return db("orders as o")
    // The ID breaks ties between orders placed in the same instant, so pages never overlap.
    .orderBy("o.created_at", "desc")
    .orderBy("o.id", "desc")
    .select("o.id", "o.created_at", "o.total_amount", "o.payment_method");
}

async function listOrders(query: Knex.QueryBuilder, { page, limit }: PaginationInput) {
  const result = await listPage(query, page, limit);
  const orders = result.data as OrderSummaryRow[];

  const orderIds = orders.map(order => order.id);
  const sellerOrders = orderIds.length === 0 ? [] : await db("seller_orders as so")
    .join("seller_profiles as s", "s.id", "so.seller_id")
    .leftJoin("order_items as i", "i.seller_order_id", "so.id")
    .whereIn("so.order_id", orderIds)
    .groupBy("so.id", "s.store_name")
    .orderBy("so.id")
    .select(
      "so.id",
      "so.order_id",
      "so.seller_id",
      "s.store_name",
      "so.subtotal",
      "so.status",
      db.raw("COALESCE(SUM(i.quantity), 0) AS item_count"),
    );

  return {
    ...result,
    data: orders.map(order => {
      const orderSellerOrders = sellerOrders.filter(sellerOrder => sellerOrder.order_id === order.id);
      return {
        ...order,
        payable_amount: payableAmount(orderSellerOrders),
        payment_method: formatPaymentMethod(order.payment_method),
        seller_orders: orderSellerOrders.map(sellerOrder => ({
          ...formatSellerOrder(sellerOrder),
          // PostgreSQL returns SUM as a bigint string; the units in one seller order fit in a number.
          item_count: Number(sellerOrder.item_count),
        })),
      };
    }),
  };
}

export async function listCustomerOrders(customerId: number, filters: PaginationInput) {
  const query = orderSummaryQuery().where("o.customer_id", customerId);
  return listOrders(query, filters);
}

export async function listAdminOrders({ status, page, limit }: OrderStatusFilters) {
  const query = orderSummaryQuery()
    .join("users as u", "u.id", "o.customer_id")
    .select(db.raw("json_build_object('id', u.id, 'name', u.name) as customer"));
  if (status) {
    // Match the order through one portion, then return all of its portions.
    query.whereExists(db("seller_orders as so")
      .whereRaw("so.order_id = o.id")
      .where("so.status", status.toLowerCase()));
  }
  return listOrders(query, { page, limit });
}
