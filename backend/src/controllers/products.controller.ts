import type { Request, Response } from "express";
import { AppError } from "../errors/AppError.js";
import { createProduct, getProduct, listSellerProducts } from "../services/products.service.js";

export async function createListing(req: Request, res: Response): Promise<void> {
  if (!req.file) throw new AppError(400, "Product photograph required");

  const data = await createProduct(res.locals.sellerId, res.locals.body, req.file.buffer);
  res.status(201).json({ success: true, data });
}

export async function sellerProducts(_req: Request, res: Response): Promise<void> {
  res.json(await listSellerProducts(res.locals.sellerId, res.locals.query));
}

export async function sellerProduct(_req: Request, res: Response): Promise<void> {
  const data = await getProduct(res.locals.sellerId, res.locals.params.id);
  res.json({ success: true, data });
}
