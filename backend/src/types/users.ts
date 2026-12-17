export const registrationRoles = ["CUSTOMER", "SELLER"] as const;

export interface User {
  id: number;
  name: string;
  email: string;
  role: typeof registrationRoles[number] | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
}

export const storedRoles = { CUSTOMER: "customer", SELLER: "seller", ADMIN: "admin" } as const;
export const publicRoles = { customer: "CUSTOMER", seller: "SELLER", admin: "ADMIN" } as const;

export interface UserRecord extends Omit<User, "role" | "status"> {
  role: keyof typeof publicRoles;
  status: "active" | "suspended";
  phone: string | null;
  password_hash: string;
}
