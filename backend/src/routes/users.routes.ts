import { Router } from "express";
import { login as loginController, registerUser } from "../controllers/users.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { login, registration } from "../validators/users.validator.js";

const router = Router();
router.post("/register", validateBody(registration), registerUser);

router.post("/login", validateBody(login), loginController);

export default router;
