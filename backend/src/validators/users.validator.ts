import { z } from "zod";
import { registrationRoles } from "../types/users.js";
import { paginationSchema } from "./common.validator.js";

export const registration = z.strictObject({
  name: z.string().trim().min(1).max(100).refine(value => !value.includes("\0"), "Invalid name"),
  email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
  password: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
  phone: z.string().trim().max(20).refine(value => !value.includes("\0"), "Invalid phone").optional(),
  role: z.enum(registrationRoles),
}).refine(value => value.password === value.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export type RegistrationInput = z.infer<typeof registration>;

export const login = z.strictObject({ email: registration.shape.email, password: z.string().min(1) });
export type LoginInput = z.infer<typeof login>;

export const updateAccount = z.strictObject({
  name: registration.shape.name.optional(),
  phone: registration.shape.phone.nullable(),
}).refine(value => Object.keys(value).length > 0);

const status = z.enum(["ACTIVE", "SUSPENDED"]);

export const adminUserFilters = paginationSchema.extend({
  search: z.string().max(255).optional(),
  status: status.optional(),
  role: z.enum(["SELLER", "ADMIN", "CUSTOMER"]).optional(),
});

export const updateUserStatus = z.strictObject({ status });

export type UpdateAccountInput = z.infer<typeof updateAccount>;
export type AdminUserFilters = z.infer<typeof adminUserFilters>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatus>;
