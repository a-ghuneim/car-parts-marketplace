import type { Request, Response } from "express";
import { placeOrder } from "../services/orders.service.js";

export async function createOrder(req: Request, res: Response): Promise<void> {
  const data = await placeOrder(req.user!.id, res.locals.body);
  res.status(201).json({ success: true, data });
}
