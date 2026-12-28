import { Router } from "express";
import { referenceController } from "../controllers/reference.controller.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema } from "../validators/common.validator.js";
import { referenceBodies, referenceFilters, type ReferenceTable } from "../validators/reference.validator.js";

function referenceRoutes(path: string, table: ReferenceTable) {
  const router = Router();
  const adminPath = `/admin${path}`;
  const controller = referenceController(table);
  const body = referenceBodies[table];

  router.get(path, controller.listActive);
  router.get(adminPath, validateQuery(referenceFilters), controller.list);
  router.post(adminPath, validateBody(body.create), controller.create);
  router.patch(`${adminPath}/:id`, validateParams(idParamSchema), validateBody(body.update), controller.update);

  return router;
}

const router = Router();

router.use(referenceRoutes("/categories", "categories"));
router.use(referenceRoutes("/car-makes", "car_makes"));

export default router;
