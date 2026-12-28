export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: Record<string, string[]>,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * A 409 checkout conflict. Its details describe the order lines to fix, in the structured
 * shape the API contract defines, instead of the usual field/message pairs.
 */
export class CheckoutConflictError extends AppError {
  constructor(
    code: "PRICE_CHANGED" | "INSUFFICIENT_STOCK" | "PRODUCT_UNAVAILABLE",
    message: string,
    public readonly conflict: { items: object[]; total_amount?: string },
  ) {
    super(409, message, undefined, code);
    this.name = "CheckoutConflictError";
  }
}
