import { Router } from "express";
import { activeModels, adminModels, createModel, updateModel } from "../controllers/models.controller.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import { createModel as createModelSchema, modelFilters, updateModel as updateModelSchema } from "../validators/models.validator.js";

const router = Router();

router.get("/car-makes/:id/models", validateParams(idParamSchema), activeModels);
router.get("/admin/car-models", validateQuery(modelFilters), adminModels);
router.post("/admin/car-models", validateBody(createModelSchema), createModel);
router.patch("/admin/car-models/:id", validateParams(idParamSchema), validateBody(updateModelSchema), updateModel);

export default router;
