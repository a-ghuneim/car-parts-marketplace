import type { Request, Response } from "express";
import { createReference, listActiveReferences, listReferences, updateReference } from "../services/reference.service.js";
import type { ReferenceTable } from "../validators/reference.validator.js";

export function referenceController(table: ReferenceTable) {
  return {
    async listActive(_req: Request, res: Response): Promise<void> {
      res.json({ success: true, data: await listActiveReferences(table) });
    },
    async list(_req: Request, res: Response): Promise<void> {
      res.json(await listReferences(table, res.locals.query));
    },
    async create(_req: Request, res: Response): Promise<void> {
      const data = await createReference(table, res.locals.body);
      res.status(201).json({ success: true, data });
    },
    async update(_req: Request, res: Response): Promise<void> {
      const data = await updateReference(table, res.locals.params.id, res.locals.body);
      res.json({ success: true, data });
    },
  };
}
