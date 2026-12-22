import { z } from "zod";
import { paginationSchema } from "./common.validator.js";

const field = (max: number) => z.string().trim().min(1).max(max).refine(value => !value.includes("\0"));

export const storeProfile = z.strictObject({
  store_name: field(150),
  phone: field(20),
  location: field(255),
  description: field(16000).nullish(),
});

export const updateStoreProfile = storeProfile.partial().refine(value => Object.keys(value).length > 0);

export const sellerFilters = paginationSchema.extend({
  search: z.string().max(255).optional(),
  approval_status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
});

export const updateApproval = z.strictObject({ approval_status: z.enum(["APPROVED", "REJECTED"]) });

export type StoreProfileInput = z.infer<typeof storeProfile>;
export type UpdateStoreProfileInput = z.infer<typeof updateStoreProfile>;
export type SellerFilters = z.infer<typeof sellerFilters>;
export type UpdateApprovalInput = z.infer<typeof updateApproval>;
