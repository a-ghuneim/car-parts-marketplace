import type { Request, Response } from "express";
import { getAdminDashboard, getSellerDashboard } from "../services/dashboard.service.js";

export async function sellerDashboard(_req: Request, res: Response): Promise<void> {
  const data = await getSellerDashboard(res.locals.sellerId);
  res.json({ success: true, data });
}

export async function adminDashboard(_req: Request, res: Response): Promise<void> {
  const data = await getAdminDashboard();
  res.json({ success: true, data });
}
