import { z } from "zod";
import { registrationRoles } from "../types/users.js";

export const registration = z.strictObject({
  name: z.string().trim().min(1).max(100).refine(value => !value.includes("\0"), "Invalid name"),
  email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(20).refine(value => !value.includes("\0"), "Invalid phone").optional(),
  role: z.enum(registrationRoles),
});

export type RegistrationInput = z.infer<typeof registration>;

export const login = z.strictObject({ email: registration.shape.email, password: z.string().min(1) });
export type LoginInput = z.infer<typeof login>;
