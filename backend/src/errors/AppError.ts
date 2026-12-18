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
