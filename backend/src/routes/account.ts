import { Router } from "express";
import { z } from "zod";
import db from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { registration } from "../validators/users.validator.js";
import { getSession } from "../services/users.service.js";

const router = Router();
const update = z.strictObject({
  name: registration.shape.name.optional(),
  phone: registration.shape.phone.nullable(),
}).refine(value => Object.keys(value).length > 0);
router.patch("/me", authenticate, validateBody(update), async (req, res) => {
  await db("users").where({ id: req.user!.id }).update(res.locals.body);
  const { user } = await getSession(req.user!.id);
  res.json({ success: true, data: user });
});
export default router;
