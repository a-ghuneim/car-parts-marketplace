import type { Request, Response } from "express";
import { getSellerOrder, listSellerOrders, updateSellerOrderStatus } from "../services/seller-orders.service.js";

export async function sellerOrders(_req: Request, res: Response): Promise<void> {
  res.json(await listSellerOrders(res.locals.sellerId, res.locals.query));
}

export async function sellerOrder(_req: Request, res: Response): Promise<void> {
  const data = await getSellerOrder(res.locals.sellerId, res.locals.params.id);
  res.json({ success: true, data });
}

export async function changeSellerOrderStatus(_req: Request, res: Response): Promise<void> {
  const data = await updateSellerOrderStatus(res.locals.sellerId, res.locals.params.id, res.locals.body.status);
  res.json({ success: true, data });
}
