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

const decimalPrice = z.string()
  .regex(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/)
  .refine(value => Number(value) <= 99_999_999.99);

export const publicProductFilters = paginationSchema.extend({
  search: z.string().trim().max(200).optional(),
  category_id: idParamSchema.shape.id.optional(),
  condition: condition.optional(),
  min_price: decimalPrice.optional(),
  max_price: decimalPrice.optional(),
  in_stock: z.enum(["true", "false"]).transform(value => value === "true").optional(),
  make_id: idParamSchema.shape.id.optional(),
  model_id: idParamSchema.shape.id.optional(),
  year: z.string().regex(/^(?:19\d{2}|20\d{2}|2100)$/).transform(Number).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).prefault("newest"),
}).refine(value => !value.min_price || !value.max_price || Number(value.min_price) <= Number(value.max_price), {
  message: "Minimum price must not exceed maximum price",
  path: ["min_price"],
}).refine(value => !value.year || value.model_id, {
  message: "Year requires model_id",
  path: ["year"],
});

const year = z.number("Enter a whole year")
  .int("Enter a whole year")
  .min(1900, "Years must be 1900 or later")
  .max(32_767, "Enter a valid year");
const compatibility = z.strictObject({
  car_model_id: databaseIdSchema,
  year_from: year,
  year_to: year,
}).refine(vehicle => vehicle.year_from <= vehicle.year_to, {
  message: "Starting year cannot exceed ending year",
  path: ["year_to"],
});

type Compatibility = z.infer<typeof compatibility>;

/** Identifies one model and year range, matching the table's unique constraint. */
export function compatibilityKey(vehicle: Compatibility) {
  return `${vehicle.car_model_id}/${vehicle.year_from}/${vehicle.year_to}`;
}

function requiredText(maxLength: number) {
  return z.string().trim().min(1).max(maxLength).refine(text => !text.includes("\0"));
}

const productFields = z.strictObject({
  name: requiredText(200),
  description: requiredText(16_000),
  category_id: databaseIdSchema,
  part_number: requiredText(100).nullish(),
  condition,
  condition_notes: requiredText(16_000).nullish(),
  price: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/).refine(price => Number(price) > 0),
  stock: z.number().int().min(0).max(2_147_483_647),
  compatibilities: z.array(compatibility).default([]),
});
export const productPatchSchema = productFields
 .extend({
   compatibilities: z.array(compatibility).optional(),
   status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
 })
 .partial();

const productSchema = productFields
  .refine(product => product.condition !== "USED" || Boolean(product.condition_notes), {
    message: "Used parts require condition notes",
    path: ["condition_notes"],
  })
  .refine(product => {
    const vehicleRanges = product.compatibilities.map(compatibilityKey);
    const uniqueRanges = new Set(vehicleRanges);
    return uniqueRanges.size === vehicleRanges.length;
  }, {
    message: "Each vehicle model and year range can be listed only once",
    path: ["compatibilities"],
  });

function parseProductJson(data: string) {
  let raw: unknown;
  try {
    raw = JSON.parse(data);
  } catch {
    throw new AppError(400, "Expected product data as JSON");
  }
  return raw;
}

function parseProductValue<T>(schema: z.ZodType<T>, raw: unknown): T {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const { fieldErrors } = z.flattenError(result.error);
    const details: Record<string, string[]> = {};
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (Array.isArray(messages)) {
        details[field] = messages.filter((message): message is string => typeof message === "string");
      }
    }
    throw new AppError(400, "Invalid product data", details);
  }
  return result.data;
}

export function parseProductData(data: string) {
  return parseProductValue(productSchema, parseProductJson(data));
}

export function parseProductPatchData(data: string) {
  return parseProductValue(productPatchSchema, parseProductJson(data));
}

export function validateProductInput(input: unknown) {
  return parseProductValue(productSchema, input);
}

export type ProductFilters = z.infer<typeof productFilters>;
export type PublicProductFilters = z.infer<typeof publicProductFilters>;
export type ProductInput = z.infer<typeof productSchema>;
export type ProductPatchInput = z.infer<typeof productPatchSchema>;
