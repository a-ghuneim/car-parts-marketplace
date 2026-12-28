import { Router } from "express";
import { adminSellers, updateApproval } from "../controllers/sellers.controller.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import { sellerFilters, updateApproval as updateApprovalSchema } from "../validators/sellers.validator.js";

const router = Router();

router.get("/", validateQuery(sellerFilters), adminSellers);
router.patch("/:id/approval", validateParams(idParamSchema), validateBody(updateApprovalSchema), updateApproval);

export default router;
