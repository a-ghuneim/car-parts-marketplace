import { Router } from "express";
import { currentUser, login as loginController, logout, registerUser } from "../controllers/users.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { login, registration } from "../validators/users.validator.js";

const router = Router();

router.post("/register", validateBody(registration), registerUser);
router.post("/login", validateBody(login), loginController);
router.post("/logout", logout);
router.get("/me", authenticate, currentUser);

export default router;
