import type { Knex } from "knex";
import { env, readDatabaseEnv } from "../../config/env.js";
import type { UserRecord } from "../../types/users.js";

const email = "admin.local@marketplace.test";
const passwordHash = "$argon2id$v=19$m=65536,t=3,p=4$bt7iF5rnC0gqRMv5zWcegg$LweHKu5FacFvlEYxxeWltNiQ65yAXep4blNXzwS2Awc";

export async function seed(db: Knex): Promise<void> {
  const { DB_HOST } = readDatabaseEnv();
  const localHosts = ["localhost", "127.0.0.1", "::1"];
  if (env.NODE_ENV === "production" || !localHosts.includes(DB_HOST)) {
    throw new Error("The local admin seed requires a local, non-production database.");
  }

  const [created] = await db<UserRecord>("users")
    .insert({
      name: "Local Marketplace Admin",
      email,
      role: "admin",
      status: "active",
      password_hash: passwordHash,
    })
    .onConflict("email")
    .ignore()
    .returning("id");

  if (created) return;

  // A rerun keeps the existing password and account status.
  const existing = await db<UserRecord>("users").where({ email }).first("role", "status");
  if (existing?.role !== "admin" || existing.status !== "active") {
    throw new Error(`An account with the email ${email} already exists and must be an active administrator.`);
  }
}
