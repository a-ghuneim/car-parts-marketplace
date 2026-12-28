import type { Request, Response } from "express";
import {
  getAdminProduct,
  listAdminProducts,
  removeAdminProduct,
} from "../services/products.service.js";

export async function adminProducts(_req: Request, res: Response): Promise<void> {
  res.json(await listAdminProducts(res.locals.query));
}

export async function adminProduct(_req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: await getAdminProduct(res.locals.params.id) });
}

export async function removeProduct(_req: Request, res: Response): Promise<void> {
  const data = await removeAdminProduct(res.locals.params.id);
  res.json({ success: true, data });
}
