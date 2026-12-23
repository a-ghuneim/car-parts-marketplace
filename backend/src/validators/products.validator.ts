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

const year = z.number().int().min(1900).max(32_767);
const compatibility = z.strictObject({
  car_model_id: databaseIdSchema,
  year_from: year,
  year_to: year,
}).refine(vehicle => vehicle.year_from <= vehicle.year_to);

function requiredText(maxLength: number) {
  return z.string().trim().min(1).max(maxLength).refine(text => !text.includes("\0"));
}

const productSchema = z.strictObject({
  name: requiredText(200),
  description: requiredText(16_000),
  category_id: databaseIdSchema,
  part_number: requiredText(100).nullish(),
  condition,
  condition_notes: requiredText(16_000).nullish(),
  price: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/).refine(price => Number(price) > 0),
  stock: z.number().int().min(0).max(2_147_483_647),
  compatibilities: z.array(compatibility).default([]),
})
  .refine(product => product.condition !== "USED" || Boolean(product.condition_notes), "Used parts require condition notes")
  .refine(product => {
    const vehicleRanges = product.compatibilities.map(vehicle =>
      `${vehicle.car_model_id}/${vehicle.year_from}/${vehicle.year_to}`,
    );
    const uniqueRanges = new Set(vehicleRanges);
    return uniqueRanges.size === vehicleRanges.length;
  }, "Duplicate compatibility");

export function parseProductData(data: string) {
  let raw: unknown;
  try {
    raw = JSON.parse(data);
  } catch {
    throw new AppError(400, "Expected product data as JSON");
  }

  const result = productSchema.safeParse(raw);
  if (!result.success) {
    const { fieldErrors } = z.flattenError(result.error);
    throw new AppError(400, "Invalid product data", fieldErrors);
  }
  return result.data;
}

export type ProductFilters = z.infer<typeof productFilters>;
export type ProductInput = z.infer<typeof productSchema>;
