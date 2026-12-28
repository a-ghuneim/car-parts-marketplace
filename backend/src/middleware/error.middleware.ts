import type { NextFunction, Request, Response } from "express";
import { AppError, CheckoutConflictError } from "../errors/AppError.js";

const defaultErrorCodes: Record<number, string> = {
  400: "VALIDATION_ERROR",
  401: "AUTH_REQUIRED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "DUPLICATE_RESOURCE",
  413: "FILE_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA_TYPE",
  429: "RATE_LIMITED",
  500: "INTERNAL_ERROR",
};

function publicError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (typeof error === "object" && error !== null) {
    const type = "type" in error ? error.type : undefined;
    const code = "code" in error ? error.code : undefined;
    if (type === "entity.parse.failed") return new AppError(400, "Invalid JSON");
    if (type === "entity.too.large") return new AppError(413, "Request body is too large");
    if (type === "encoding.unsupported" || type === "charset.unsupported") {
      return new AppError(415, "Unsupported request encoding");
    }
    // PostgreSQL reports duplicate values and invalid references with these codes.
    if (code === "23505") return new AppError(409, "A record already exists");
    if (code === "23503") return new AppError(409, "A record relationship prevents this operation");
  }

  console.error("Unexpected request error");
  return new AppError(500, "Internal server error");
}

export function errorHandler(error: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  const appError = publicError(error);
  const { statusCode, message, details, code } = appError;
  const fieldErrors = details && Object.entries(details).flatMap(([field, messages]) =>
    messages.map(message => ({ field, message })),
  );
  res.status(statusCode).json({
    success: false,
    error: {
      code: code ?? defaultErrorCodes[statusCode],
      message,
      details: appError instanceof CheckoutConflictError ? appError.conflict : fieldErrors,
    },
  });
}
