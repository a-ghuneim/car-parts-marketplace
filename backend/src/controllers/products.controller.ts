import type { Request, Response } from "express";
import { AppError } from "../errors/AppError.js";
import {
  createProduct,
  getProduct,
  getPublicProduct,
  listPublicProducts,
  listSellerProducts,
  updateProduct,
} from "../services/products.service.js";

export async function publicProducts(_req: Request, res: Response): Promise<void> {
  res.json(await listPublicProducts(res.locals.query));
}

export async function publicProduct(_req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: await getPublicProduct(res.locals.params.id) });
}

export async function createListing(req: Request, res: Response): Promise<void> {
  if (!req.file) throw new AppError(400, "Product photograph required");

  const data = await createProduct(res.locals.sellerId, res.locals.body, req.file.buffer);
  res.status(201).json({ success: true, data });
}

export async function updateListing(req: Request, res: Response): Promise<void> {
  const data = await updateProduct(
    res.locals.sellerId,
    res.locals.params.id,
    res.locals.body,
    req.file?.buffer,
  );
  res.json({ success: true, data });
}

export async function sellerProducts(_req: Request, res: Response): Promise<void> {
  res.json(await listSellerProducts(res.locals.sellerId, res.locals.query));
}

export async function sellerProduct(_req: Request, res: Response): Promise<void> {
  const data = await getProduct(res.locals.sellerId, res.locals.params.id);
  res.json({ success: true, data });
}
