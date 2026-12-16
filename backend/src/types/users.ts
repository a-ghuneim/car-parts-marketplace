export const registrationRoles = ["CUSTOMER", "SELLER"] as const;

export interface User {
  id: number;
  name: string;
  email: string;
  role: typeof registrationRoles[number] | "ADMIN";
  seller_status: "PENDING" | "APPROVED" | "REJECTED" | null;
}

export type UserRecord = User & { password_hash: string };
