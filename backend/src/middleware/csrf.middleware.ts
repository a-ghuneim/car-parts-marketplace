import type { RequestHandler } from "express";
import { AppError } from "../errors/AppError.js";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export const protectCsrf: RequestHandler = (req, _res, next) => {
  // A browser needs CORS permission to send a custom header across origins.
  if (!safeMethods.has(req.method) && req.get("X-CSRF-Protection") !== "1") {
    throw new AppError(403, "Request is missing CSRF protection", undefined, "CSRF_REQUIRED");
  }

  next();
};
