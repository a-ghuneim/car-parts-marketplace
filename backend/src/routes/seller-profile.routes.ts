import { Router } from "express";
import { createStore, storeProfile, updateStore } from "../controllers/sellers.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { storeProfile as storeProfileSchema, updateStoreProfile } from "../validators/sellers.validator.js";

const router = Router();

router.get("/", storeProfile);
router.post("/", validateBody(storeProfileSchema), createStore);
router.patch("/", validateBody(updateStoreProfile), updateStore);

export default router;
