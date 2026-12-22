import type { Request, Response } from "express";
import {
  createUser,
  getSession,
  listAdminUsers,
  loginUser,
  setUserStatus,
  updateUserAccount,
} from "../services/users.service.js";

export async function registerUser(_req: Request, res: Response): Promise<void> {
  const user = await createUser(res.locals.body);
  res.status(201).json({
    success: true,
    data: user,
    user,
    message: user.role === "SELLER"
      ? "Seller account created. Log in and create your store profile. You can sell once an administrator approves your store."
      : "Your customer account has been created.",
  });
}

export async function login(_req: Request, res: Response): Promise<void> {
  const data = await loginUser(res.locals.body);
  res.set("Cache-Control", "no-store").json({ success: true, data });
}

export async function currentUser(req: Request, res: Response): Promise<void> {
  const data = await getSession(req.user!.id);
  res.set("Cache-Control", "no-store").json({ success: true, data });
}

export async function updateAccount(req: Request, res: Response): Promise<void> {
  const data = await updateUserAccount(req.user!.id, res.locals.body);
  res.json({ success: true, data });
}

export async function adminUsers(_req: Request, res: Response): Promise<void> {
  res.json(await listAdminUsers(res.locals.query));
}

export async function updateUserStatus(_req: Request, res: Response): Promise<void> {
  const data = await setUserStatus(res.locals.params.id, res.locals.body);
  res.json({ success: true, data });
}
