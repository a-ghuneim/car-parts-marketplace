import { Router } from "express";
import { changeSellerOrderStatus, sellerOrder, sellerOrders } from "../controllers/seller-orders.controller.js";
import { requireApprovedSeller } from "../middleware/authorization.middleware.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import { orderStatusFiltersSchema, updateSellerOrderStatusSchema } from "../validators/orders.validator.js";

const router = Router();

router.use(requireApprovedSeller);
router.get("/", validateQuery(orderStatusFiltersSchema), sellerOrders);
router.get("/:id", validateParams(idParamSchema), sellerOrder);
router.patch("/:id/status", validateParams(idParamSchema), validateBody(updateSellerOrderStatusSchema), changeSellerOrderStatus);

export default router;
