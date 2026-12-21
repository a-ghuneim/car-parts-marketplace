import { Router } from "express";
import { z } from "zod";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { getSession } from "../services/users.service.js";

const router = Router();
const field = (max: number) => z.string().trim().min(1).max(max).refine(s => !s.includes("\0"));
const profile = z.strictObject({ store_name: field(150), phone: field(20), location: field(255),
  description: field(16000).nullish() });
router.get("/", async (req, res) => {
  const { seller_profile } = await getSession(req.user!.id);
  if (!seller_profile) throw new AppError(404, "Store profile not found");
  res.json({ success: true, data: seller_profile });
});
router.post("/", validateBody(profile), async (req, res) => {
  await db("seller_profiles").insert({ ...res.locals.body, user_id: req.user!.id, approval_status: "pending" });
  res.status(201).json({ success: true, data: (await getSession(req.user!.id)).seller_profile });
});
router.patch("/", validateBody(profile.partial().refine(v => Object.keys(v).length > 0)), async (req, res) => {
  const count = await db("seller_profiles").where({ user_id: req.user!.id }).update(res.locals.body);
  if (!count) throw new AppError(404, "Store profile not found");
  res.json({ success: true, data: (await getSession(req.user!.id)).seller_profile });
});
export default router;
