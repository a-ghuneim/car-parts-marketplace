import { z } from "zod";
import { databaseIdSchema, idParamSchema, paginationSchema } from "./common.validator.js";
import { referenceFilters, referenceName } from "./reference.validator.js";

export const modelFilters = paginationSchema.extend({
  make_id: idParamSchema.shape.id.optional(),
  search: referenceFilters.shape.search,
  is_active: referenceFilters.shape.is_active,
});

export const createModel = z.strictObject({ name: referenceName, make_id: databaseIdSchema });
export const updateModel = z.strictObject({ name: referenceName, is_active: z.boolean() })
  .partial()
  .refine(value => Object.keys(value).length > 0);

export type ModelFilters = z.infer<typeof modelFilters>;
export type CreateModelInput = z.infer<typeof createModel>;
export type UpdateModelInput = z.infer<typeof updateModel>;
