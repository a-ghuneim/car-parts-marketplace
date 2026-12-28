import { Router } from "express";
import { createOrder, customerOrder, customerOrders } from "../controllers/orders.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/authorization.middleware.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import { createOrderSchema, orderListQuerySchema } from "../validators/orders.validator.js";

const router = Router();

router.use(authenticate, requireRole("CUSTOMER"));
router.get("/", validateQuery(orderListQuerySchema), customerOrders);
router.get("/:id", validateParams(idParamSchema), customerOrder);
router.post("/", validateBody(createOrderSchema), createOrder);

export default router;
