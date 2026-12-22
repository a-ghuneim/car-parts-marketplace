import { z } from "zod";
import { AppError } from "../errors/AppError.js";
import { databaseIdSchema, idParamSchema, paginationSchema } from "./common.validator.js";

const condition = z.enum(["NEW", "USED"]);

export const productFilters = paginationSchema.extend({
  search: z.string().max(200).optional(),
  category_id: idParamSchema.shape.id.optional(),
  condition: condition.optional(),
  status: z.enum(["ACTIVE", "ARCHIVED", "REMOVED"]).optional(),
});

const year = z.number().int().min(1900).max(32767);
const compatibility = z.strictObject({
  car_model_id: databaseIdSchema,
  year_from: year,
  year_to: year,
}).refine(value => value.year_from <= value.year_to);
const field = (max: number) => z.string().trim().min(1).max(max).refine(value => !value.includes("\0"));

const product = z.strictObject({
  name: field(200),
  description: field(16000),
  category_id: databaseIdSchema,
  part_number: field(100).nullish(),
  condition,
  condition_notes: field(16000).nullish(),
  price: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/).refine(value => Number(value) > 0),
  stock: z.number().int().min(0).max(2147483647),
  compatibilities: z.array(compatibility).default([]),
})
  .refine(value => value.condition !== "USED" || Boolean(value.condition_notes), "Used parts require condition notes")
  .refine(value => new Set(value.compatibilities.map(fit => `${fit.car_model_id}/${fit.year_from}/${fit.year_to}`)).size
    === value.compatibilities.length, "Duplicate compatibility");

export function parseProductData(data: string) {
  let raw: unknown;
  try {
    raw = JSON.parse(data);
  } catch {
    throw new AppError(400, "Expected product data as JSON");
  }

  const result = product.safeParse(raw);
  if (!result.success) throw new AppError(400, "Invalid product data", z.flattenError(result.error).fieldErrors);
  return result.data;
}

export type ProductFilters = z.infer<typeof productFilters>;
export type ProductInput = z.infer<typeof product>;
