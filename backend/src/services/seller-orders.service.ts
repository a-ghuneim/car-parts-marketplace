import type { Knex } from "knex";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import type { OrderStatusFilters, SellerOrderStatus } from "../validators/orders.validator.js";
import { formatOrderItem, formatPaymentMethod, orderItemsQuery } from "./orders.service.js";
import { listPage } from "./pagination.service.js";

interface SellerOrderDetailRow {
  id: number;
  order_id: number;
  status: string;
  subtotal: string;
  created_at: Date;
  payment_method: string;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  notes: string | null;
}

const allowedTransitions: Record<string, SellerOrderStatus[]> = {
  pending: ["CONFIRMED", "CANCELLED"],
  confirmed: ["SHIPPED", "CANCELLED"],
  shipped: ["DELIVERED"],
  delivered: [],
  cancelled: [],
};
const maxStock = 2_147_483_647;

function sellerOrderDetailsQuery(connection: Knex, sellerId: number | null) {
  const query = connection("seller_orders as so")
    .join("orders as o", "o.id", "so.order_id")
    .select(
      "so.id", "so.order_id", "so.status", "so.subtotal", "so.created_at",
      "o.payment_method", "o.recipient_name", "o.recipient_phone", "o.shipping_address", "o.notes",
    );
  if (sellerId !== null) {
    query.where("so.seller_id", sellerId);
  }
  return query;
}

async function addOrderItems(connection: Knex, orders: SellerOrderDetailRow[]) {
  if (orders.length === 0) {
    return [];
  }
  const items = await orderItemsQuery(connection).whereIn("seller_order_id", orders.map(order => order.id));
  return orders.map(order => ({
    ...order,
    status: order.status.toUpperCase(),
    payment_method: formatPaymentMethod(order.payment_method),
    items: items.filter(item => item.seller_order_id === order.id).map(formatOrderItem),
  }));
}

export async function listSellerOrders(sellerId: number, { status, page, limit }: OrderStatusFilters) {
  const query = sellerOrderDetailsQuery(db, sellerId).orderBy("so.created_at", "desc").orderBy("so.id", "desc");
  if (status) {
    query.where("so.status", status.toLowerCase());
  }
  const result = await listPage(query, page, limit);
  return { ...result, data: await addOrderItems(db, result.data) };
}

export async function getSellerOrder(sellerId: number | null, orderId: number, connection: Knex = db) {
  const order = await sellerOrderDetailsQuery(connection, sellerId).where("so.id", orderId).first();
  if (!order) {
    throw new AppError(404, "Seller order not found");
  }
  const [details] = await addOrderItems(connection, [order]);
  return details;
}

async function restoreStock(transaction: Knex.Transaction, sellerOrderId: number) {
  const items = await transaction("order_items")
    .where("seller_order_id", sellerOrderId)
    .orderBy("product_id")
    .select("product_id", "quantity");
  for (const item of items) {
    // Match checkout's product lock order so the two operations can share products safely.
    const updatedRows = await transaction("products")
      .where("id", item.product_id)
      .where("stock", "<=", maxStock - item.quantity)
      .increment("stock", item.quantity);
    if (updatedRows !== 1) {
      throw new AppError(409, "Lower the listing's stock before cancelling this order.", undefined, "STOCK_LIMIT_EXCEEDED");
    }
  }
}

export async function updateSellerOrderStatus(sellerId: number | null, orderId: number, status: SellerOrderStatus) {
  return db.transaction(async transaction => {
    const query = transaction("seller_orders").where("id", orderId);
    if (sellerId !== null) {
      query.where("seller_id", sellerId);
    }

    // Read the current status under a lock so retries and concurrent cancellations restore stock once.
    const order = await query.forUpdate().first("status");
    if (!order) {
      throw new AppError(404, "Seller order not found");
    }

    const nextStatus = status.toLowerCase();
    if (order.status !== nextStatus) {
      if (!allowedTransitions[order.status].includes(status)) {
        throw new AppError(409, `Cannot change an order from ${order.status} to ${nextStatus}.`, undefined, "INVALID_STATUS_TRANSITION");
      }
      if (status === "CANCELLED") {
        await restoreStock(transaction, orderId);
      }
      await transaction("seller_orders").where("id", orderId).update({ status: nextStatus });
    }

    return getSellerOrder(sellerId, orderId, transaction);
  });
}
