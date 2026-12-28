import type { NextFunction, Request, Response } from "express";
import { jwtVerify } from "jose";
import { sessionCookieName } from "../config/auth.js";
import db from "../config/database.js";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";
import type {} from "../types/auth.js";
import { publicRoles, type UserRecord } from "../types/users.js";

const key = new TextEncoder().encode(env.JWT_SECRET);

function unauthorized(): never {
  throw new AppError(401, "Authentication required");
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  res.set("Cache-Control", "no-store");
  const token = req.cookies[sessionCookieName];
  if (typeof token !== "string" || !token) unauthorized();

  let subject: string | undefined;
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      requiredClaims: ["sub", "exp"],
    });
    subject = payload.sub;
  } catch {
    unauthorized();
  }

  if (typeof subject !== "string" || !/^[1-9]\d*$/.test(subject) || Number(subject) > 2147483647) {
    unauthorized();
  }

  const account = await db<UserRecord>("users")
    .select("id", "role", "status")
    .where("id", subject)
    .first();
  if (!account) unauthorized();
  if (account.status !== "active") throw new AppError(403, "Account is not active");

  req.user = { id: account.id, role: publicRoles[account.role], status: "ACTIVE" };
  next();
}
