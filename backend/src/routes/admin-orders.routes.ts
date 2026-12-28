import { Router } from "express";
import { adminOrder, adminOrders, changeAdminSellerOrderStatus } from "../controllers/admin-orders.controller.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import { orderStatusFiltersSchema, updateSellerOrderStatusSchema } from "../validators/orders.validator.js";

const router = Router();

router.get("/orders", validateQuery(orderStatusFiltersSchema), adminOrders);
router.get("/orders/:id", validateParams(idParamSchema), adminOrder);
router.patch("/seller-orders/:id/status", validateParams(idParamSchema), validateBody(updateSellerOrderStatusSchema), changeAdminSellerOrderStatus);

export default router;
