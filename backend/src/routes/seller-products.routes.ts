import { Router } from "express";
import { sellerProduct, sellerProducts } from "../controllers/products.controller.js";
import { requireApprovedSeller } from "../middleware/authorization.middleware.js";
import { validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import { productFilters } from "../validators/products.validator.js";

const router = Router();

router.use(requireApprovedSeller);
router.get("/", validateQuery(productFilters), sellerProducts);
router.get("/:id", validateParams(idParamSchema), sellerProduct);

export default router;
