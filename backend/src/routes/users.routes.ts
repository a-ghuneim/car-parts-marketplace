import { Router } from "express";
import { registerUser } from "../controllers/users.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { registration } from "../validators/users.validator.js";

const router = Router();
router.post("/register", validateBody(registration), registerUser);

export default router;
