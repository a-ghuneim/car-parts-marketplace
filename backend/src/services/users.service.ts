import { argon2id, hash } from "argon2";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import type { User, UserRecord } from "../types/users.js";
import type { RegistrationInput } from "../validators/users.validator.js";

export async function createUser({ name, email, password, role }: RegistrationInput): Promise<User> {
  const [user] = await db<UserRecord>("users")
    .insert({
      name,
      email,
      role,
      password_hash: await hash(password, { type: argon2id }),
      seller_status: role === "SELLER" ? "PENDING" : null,
    })
    .onConflict("email")
    .ignore()
    .returning(["id", "name", "email", "role", "seller_status"]);

  if (!user) throw new AppError(409, "An account with this email already exists.");
  return user;
}
