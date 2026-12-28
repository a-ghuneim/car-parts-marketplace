import type { Request, Response } from "express";
import { getAdminOrder, listAdminOrders } from "../services/orders.service.js";
import { updateSellerOrderStatus } from "../services/seller-orders.service.js";

export async function adminOrders(_req: Request, res: Response): Promise<void> {
  res.json(await listAdminOrders(res.locals.query));
}

export async function adminOrder(_req: Request, res: Response): Promise<void> {
  const data = await getAdminOrder(res.locals.params.id);
  res.json({ success: true, data });
}

export async function changeAdminSellerOrderStatus(_req: Request, res: Response): Promise<void> {
  const data = await updateSellerOrderStatus(null, res.locals.params.id, res.locals.body.status);
  res.json({ success: true, data });
}
