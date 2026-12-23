import { Router } from "express";
import { sellerDashboard } from "../controllers/dashboard.controller.js";
import { requireApprovedSeller } from "../middleware/authorization.middleware.js";

const router = Router();

router.get("/", requireApprovedSeller, sellerDashboard);

export default router;
