import { z } from "zod";
import { idParamSchema } from "./common.validator.js";
import { productFilters } from "./products.validator.js";

export const adminProductFilters = productFilters.extend({
  seller_id: idParamSchema.shape.id.optional(),
});

export const removeAdminProductSchema = z.strictObject({
  status: z.literal("REMOVED"),
});

export type AdminProductFilters = z.infer<typeof adminProductFilters>;
