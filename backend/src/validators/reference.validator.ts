import { z } from "zod";
import { paginationSchema } from "./common.validator.js";

export const referenceName = z.string().trim().min(1).max(100).refine(value => !value.includes("\0"));

export const referenceFilters = paginationSchema.extend({
  search: z.string().max(100).optional(),
  is_active: z.enum(["true", "false"]).optional(),
});

const carMake = z.strictObject({ name: referenceName });
const category = carMake.extend({ description: z.string().trim().nullish() });

export const referenceBodies = {
  categories: {
    create: category,
    update: category.extend({ is_active: z.boolean() }).partial().refine(value => Object.keys(value).length > 0),
  },
  car_makes: {
    create: carMake,
    update: carMake.extend({ is_active: z.boolean() }).partial().refine(value => Object.keys(value).length > 0),
  },
};

export type ReferenceTable = keyof typeof referenceBodies;
export type ReferenceFilters = z.infer<typeof referenceFilters>;
export type CreateReferenceInput = z.infer<typeof referenceBodies.categories.create>;
export type UpdateReferenceInput = z.infer<typeof referenceBodies.categories.update>;
