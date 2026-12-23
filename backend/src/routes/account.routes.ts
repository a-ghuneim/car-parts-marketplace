import { Router } from "express";
import { updateAccount } from "../controllers/users.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { updateAccount as updateAccountSchema } from "../validators/users.validator.js";

const router = Router();

router.patch("/me", authenticate, validateBody(updateAccountSchema), updateAccount);

export default router;
