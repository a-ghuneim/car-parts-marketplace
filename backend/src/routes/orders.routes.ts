import { Router } from "express";
import { createOrder } from "../controllers/orders.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/authorization.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { createOrderSchema } from "../validators/orders.validator.js";

const router = Router();

router.post("/", authenticate, requireRole("CUSTOMER"), validateBody(createOrderSchema), createOrder);

export default router;
