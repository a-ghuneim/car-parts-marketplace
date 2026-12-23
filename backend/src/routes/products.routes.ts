import { Router } from "express";
import { createListing } from "../controllers/products.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireApprovedSeller } from "../middleware/authorization.middleware.js";
import { parseProductUpload, validateProductData } from "../middleware/product-upload.middleware.js";

const router = Router();

router.post("/", authenticate, requireApprovedSeller, parseProductUpload, validateProductData, createListing);

export default router;
