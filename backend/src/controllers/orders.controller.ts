import type { Request, Response } from "express";
import { getCustomerOrder, listCustomerOrders, placeOrder } from "../services/orders.service.js";

export async function createOrder(req: Request, res: Response): Promise<void> {
  const data = await placeOrder(req.user!.id, res.locals.body);
  res.status(201).json({ success: true, data });
}

export async function customerOrders(req: Request, res: Response): Promise<void> {
  res.json(await listCustomerOrders(req.user!.id, res.locals.query));
}

export async function customerOrder(req: Request, res: Response): Promise<void> {
  // Scoped to the signed-in customer, so another customer's order is a 404, not a 403:
  // the response never reveals whether that order exists.
  const data = await getCustomerOrder(req.user!.id, res.locals.params.id);
  res.json({ success: true, data });
}
