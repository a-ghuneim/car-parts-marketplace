import type { Request, Response } from "express";
import {
  createStoreProfile,
  getStoreProfile,
  listSellers,
  setSellerApproval,
  updateStoreProfile,
} from "../services/sellers.service.js";

export async function storeProfile(req: Request, res: Response): Promise<void> {
  const data = await getStoreProfile(req.user!.id);
  res.json({ success: true, data });
}

export async function createStore(req: Request, res: Response): Promise<void> {
  const data = await createStoreProfile(req.user!.id, res.locals.body);
  res.status(201).json({ success: true, data });
}

export async function updateStore(req: Request, res: Response): Promise<void> {
  const data = await updateStoreProfile(req.user!.id, res.locals.body);
  res.json({ success: true, data });
}

export async function adminSellers(_req: Request, res: Response): Promise<void> {
  res.json(await listSellers(res.locals.query));
}

export async function updateApproval(_req: Request, res: Response): Promise<void> {
  const data = await setSellerApproval(res.locals.params.id, res.locals.body);
  res.json({ success: true, data });
}
