import type { Request, Response } from "express";
import { createCarModel, listActiveModels, listCarModels, updateCarModel } from "../services/models.service.js";

export async function activeModels(_req: Request, res: Response): Promise<void> {
  const data = await listActiveModels(res.locals.params.id);
  res.json({ success: true, data });
}

export async function adminModels(_req: Request, res: Response): Promise<void> {
  res.json(await listCarModels(res.locals.query));
}

export async function createModel(_req: Request, res: Response): Promise<void> {
  const data = await createCarModel(res.locals.body);
  res.status(201).json({ success: true, data });
}

export async function updateModel(_req: Request, res: Response): Promise<void> {
  const data = await updateCarModel(res.locals.params.id, res.locals.body);
  res.json({ success: true, data });
}
