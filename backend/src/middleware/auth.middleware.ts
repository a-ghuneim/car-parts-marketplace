import type { NextFunction, Request, Response } from "express";
import { jwtVerify } from "jose";
import db from "../config/database.js";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";
import type {} from "../types/auth.js";
import { publicRoles, type UserRecord } from "../types/users.js";

const key = new TextEncoder().encode(env.JWT_SECRET);

function unauthorized(res: Response): never {
  res.set("WWW-Authenticate", "Bearer");
  throw new AppError(401, "Authentication required");
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = /^Bearer +([^\s]+)$/i.exec(req.get("Authorization") ?? "")?.[1];
  if (!token) unauthorized(res);

  let subject: string | undefined;
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      requiredClaims: ["sub", "exp"],
    });
    subject = payload.sub;
  } catch {
    unauthorized(res);
  }

  if (typeof subject !== "string" || !/^[1-9]\d*$/.test(subject) || Number(subject) > 2147483647) {
    unauthorized(res);
  }

  const account = await db<UserRecord>("users")
    .select("id", "role", "status")
    .where("id", subject)
    .first();
  if (!account) unauthorized(res);
  if (account.status !== "active") throw new AppError(403, "Account is not active");

  req.user = { id: account.id, role: publicRoles[account.role], status: "ACTIVE" };
  next();
}
