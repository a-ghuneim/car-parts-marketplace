export interface AuthenticatedUser {
  id: number;
  role: "CUSTOMER" | "SELLER" | "ADMIN";
  status: "ACTIVE";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
