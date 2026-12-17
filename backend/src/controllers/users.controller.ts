import type { Request, Response } from "express";
import { createUser, getSession, loginUser } from "../services/users.service.js";

export async function registerUser(_req: Request, res: Response): Promise<void> {
  const user = await createUser(res.locals.body);
  res.status(201).json({
    user,
    message: user.role === "SELLER"
      ? "Seller account created. An administrator must approve your account before you can sell."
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
