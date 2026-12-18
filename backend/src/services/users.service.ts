import { argon2id, hash, verify } from "argon2";
import { SignJWT } from "jose";
import { env } from "../config/env.js";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import {
  publicRoles,
  storedRoles,
  type User,
  type UserRecord,
} from "../types/users.js";
import type {
  LoginInput,
  RegistrationInput,
} from "../validators/users.validator.js";

export async function createUser({
  name,
  email,
  password,
  role,
  phone,
}: RegistrationInput): Promise<User> {
  const [user] = await db<UserRecord>("users")
    .insert({
      name,
      email,
      phone: phone || null,
      role: storedRoles[role],
      password_hash: await hash(password, { type: argon2id }),
    })
    .onConflict("email")
    .ignore()
    .returning(["id", "name", "email", "phone", "role", "status"]);

  if (!user)
    throw new AppError(409, "An account with this email already exists.", undefined, "EMAIL_EXISTS");
  return {
    ...user,
    role,
    status: user.status === "active" ? "ACTIVE" : "SUSPENDED",
  };
}

const accessTokenLifetime = 3600;
// Run the same password verification when an email has no matching account.
const dummyPasswordHash = hash("unused login placeholder", { type: argon2id });

export async function loginUser({ email, password }: LoginInput) {
  const account = await db<UserRecord>("users")
    .select("id", "name", "email", "phone", "role", "status", "password_hash")
    .where({ email })
    .first();
  const digest = account?.password_hash ?? await dummyPasswordHash;
  const matches = digest.startsWith("$argon2") && await verify(digest, password);
  if (!matches || !account)
    throw new AppError(
      401,
      "Invalid email or password.",
      undefined,
      "INVALID_CREDENTIALS",
    );
  if (account.status !== "active")
    throw new AppError(
      403,
      "Account is suspended.",
      undefined,
      "ACCOUNT_SUSPENDED",
    );

  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(account.id))
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + accessTokenLifetime)
    .sign(new TextEncoder().encode(env.JWT_SECRET));

  return {
    access_token: token,
    token_type: "Bearer",
    expires_in: accessTokenLifetime,
    ...(await getSession(account.id)),
  };
}

export async function getSession(userId: number) {
  const user = await db<UserRecord>("users")
    .where({ id: userId, status: "active" })
    .first("id", "name", "email", "phone", "role");
  if (!user) throw new AppError(403, "Account is not active");
  const profile =
    user.role === "seller"
      ? await db("seller_profiles")
          .where({ user_id: user.id })
          .first(
            "id",
            "user_id",
            "store_name",
            "phone",
            "location",
            "description",
            "approval_status",
          )
      : null;
  return {
    user: { ...user, role: publicRoles[user.role], status: "ACTIVE" },
    seller_profile: profile
      ? { ...profile, approval_status: profile.approval_status.toUpperCase() }
      : null,
  };
}
