import { Router } from "express";
import {
  adminProduct,
  adminProducts,
  removeProduct,
} from "../controllers/admin-products.controller.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import {
  adminProductFilters,
  removeAdminProductSchema,
} from "../validators/admin-products.validator.js";

const router = Router();

router.get("/", validateQuery(adminProductFilters), adminProducts);
router.get("/:id", validateParams(idParamSchema), adminProduct);
router.patch(
  "/:id/status",
  validateParams(idParamSchema),
  validateBody(removeAdminProductSchema),
  removeProduct,
);

export default router;
