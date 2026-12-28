import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { demoProductImageDirectory, uploadDirectory } from "./config/uploads.js";
import { AppError } from "./errors/AppError.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { apiLimiter } from "./middleware/rate-limit.middleware.js";
import { logRequest } from "./middleware/request-log.middleware.js";
import { authenticate } from "./middleware/auth.middleware.js";
import { requireRole } from "./middleware/authorization.middleware.js";
import { protectCsrf } from "./middleware/csrf.middleware.js";
import accountRoutes from "./routes/account.routes.js";
import adminDashboardRoutes from "./routes/admin-dashboard.routes.js";
import adminOrdersRoutes from "./routes/admin-orders.routes.js";
import adminProductsRoutes from "./routes/admin-products.routes.js";
import adminSellersRoutes from "./routes/admin-sellers.routes.js";
import adminUsersRoutes from "./routes/admin-users.routes.js";
import authRoutes from "./routes/auth.routes.js";
import healthRoutes from "./routes/health.routes.js";
import modelsRoutes from "./routes/models.routes.js";
import ordersRoutes from "./routes/orders.routes.js";
import productsRoutes from "./routes/products.routes.js";
import referenceRoutes from "./routes/reference.routes.js";
import sellerDashboardRoutes from "./routes/seller-dashboard.routes.js";
import sellerOrdersRoutes from "./routes/seller-orders.routes.js";
import sellerProductsRoutes from "./routes/seller-products.routes.js";
import sellerProfileRoutes from "./routes/seller-profile.routes.js";

const app = express();

app.disable("x-powered-by");
if (env.TRUSTED_PROXY_IPS.length > 0) {
  app.set("trust proxy", env.TRUSTED_PROXY_IPS);
}

app.use(helmet());
app.use(logRequest);
app.use(cors({
  origin: env.CORS_ALLOWED_ORIGINS,
  credentials: true,
}));

// Health checks have their own router so they run outside the API rate limit.
app.use("/api/health", healthRoutes);
app.use("/api", apiLimiter, cookieParser(), protectCsrf, express.json({ limit: "16kb" }));
app.use("/api/auth", authRoutes);

// These checks run before any routes under /api/admin or /api/seller.
app.use("/api/admin", authenticate, requireRole("ADMIN"));
app.use("/api/seller", authenticate, requireRole("SELLER"));

const productImageOptions: Parameters<typeof express.static>[1] = {
  index: false,
  setHeaders: res => res.setHeader("Cross-Origin-Resource-Policy", "cross-origin"),
};
app.use("/uploads/demo-products", express.static(demoProductImageDirectory, productImageOptions));
app.use("/uploads", express.static(uploadDirectory, productImageOptions));
app.use("/api/users", accountRoutes);
app.use("/api/seller/profile", sellerProfileRoutes);
app.use("/api/admin/users", adminUsersRoutes);
app.use("/api/admin/sellers", adminSellersRoutes);
app.use("/api/admin/products", adminProductsRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api/admin", adminOrdersRoutes);
app.use("/api/seller/dashboard", sellerDashboardRoutes);
app.use("/api/seller/orders", sellerOrdersRoutes);
app.use("/api", referenceRoutes);
app.use("/api", modelsRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/seller/products", sellerProductsRoutes);
app.use("/api/orders", ordersRoutes);

app.use((_req, _res, next) => {
  next(new AppError(404, "Route not found"));
});
app.use(errorHandler);

export default app;
