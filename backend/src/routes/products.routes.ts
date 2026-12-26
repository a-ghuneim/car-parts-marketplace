import { Router } from "express";
import {
  createListing,
  publicProduct,
  publicProducts,
  updateListing,
} from "../controllers/products.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireApprovedSeller } from "../middleware/authorization.middleware.js";
import {
  parseProductUpload,
  validateProductData,
  validateProductPatchData,
} from "../middleware/product-upload.middleware.js";
import { validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import { publicProductFilters } from "../validators/products.validator.js";

const router = Router();

router.get("/", validateQuery(publicProductFilters), publicProducts);
router.get("/:id", validateParams(idParamSchema), publicProduct);
router.post("/", authenticate, requireApprovedSeller, parseProductUpload, validateProductData, createListing);
router.patch(
  "/:id",
  authenticate,
  requireApprovedSeller,
  validateParams(idParamSchema),
  parseProductUpload,
  validateProductPatchData,
  updateListing,
);

export default router;
