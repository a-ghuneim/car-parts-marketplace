import type { RequestHandler } from "express";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import type { AuthenticatedUser } from "../types/auth.js";

export function requireRole(role: AuthenticatedUser["role"]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new AppError(401, "Authentication required");
    if (req.user.role !== role) throw new AppError(403, "Access denied", undefined, "FORBIDDEN");
    next();
  };
}

export const requireApprovedSeller: RequestHandler = async (req, res, next) => {
  if (!req.user) throw new AppError(401, "Authentication required");
  const profile = await db("seller_profiles")
    .where({ user_id: req.user.id, approval_status: "approved" }).first("id");
  if (req.user.role !== "SELLER" || !profile) {
    throw new AppError(403, "Seller approval required", undefined, "SELLER_NOT_APPROVED");
  }
  res.locals.sellerId = profile.id;
  next();
};

export function requireOwner(table: "products" | "orders" | "seller_orders"): RequestHandler {
  return async (req, res, next) => {
    if (!req.user) throw new AppError(401, "Authentication required");
    const id = String(req.params.id);
    if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) throw new AppError(404, "Resource not found");
    const owner = table === "orders" ? { customer_id: req.user.id } : { seller_id: res.locals.sellerId };
    const resource = await db(table).where({ id, ...owner }).first("id");
    if (!resource) throw new AppError(404, "Resource not found");
    next();
  };
}
