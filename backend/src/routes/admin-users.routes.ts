import { Router } from "express";
import { adminUsers, updateUserStatus } from "../controllers/users.controller.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import { adminUserFilters, updateUserStatus as updateUserStatusSchema } from "../validators/users.validator.js";

const router = Router();

router.get("/", validateQuery(adminUserFilters), adminUsers);
router.patch("/:id/status", validateParams(idParamSchema), validateBody(updateUserStatusSchema), updateUserStatus);

export default router;
