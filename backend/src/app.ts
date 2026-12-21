import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { AppError } from "./errors/AppError.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { apiLimiter } from "./middleware/rate-limit.middleware.js";
import { logRequest } from "./middleware/request-log.middleware.js";
import { authenticate } from "./middleware/auth.middleware.js";
import { requireRole } from "./middleware/authorization.middleware.js";
import { uploads } from "./routes/productCreate.js";
import healthRoutes from "./routes/health.routes.js";
import usersRoutes from "./routes/users.routes.js";

import account from "./routes/account.js";

import store from "./routes/store.js";

import adminUsers from "./routes/adminUsers.js";

import adminSellers from "./routes/adminSellers.js";

import reference from "./routes/reference.js";

import models from "./routes/models.js";

import productCreate from "./routes/productCreate.js";

import sellerProducts from "./routes/sellerProducts.js";

const app = express();

app.disable("x-powered-by");
if (env.TRUSTED_PROXY_IPS.length > 0) {
  app.set("trust proxy", env.TRUSTED_PROXY_IPS);
}

app.use(helmet());
app.use(logRequest);
app.use(cors({
  origin: env.CORS_ALLOWED_ORIGINS,
  credentials: false,
}));
app.use("/api/health", healthRoutes);
app.use("/api", apiLimiter, express.json({ limit: "16kb" }));
app.use("/api/auth", usersRoutes);
app.use("/api/admin", authenticate, requireRole("ADMIN"));
app.use("/api/seller", authenticate, requireRole("SELLER"));
app.use("/uploads", uploads);

app.use("/api/users", account);

app.use("/api/seller/profile", store);

app.use("/api/admin/users", adminUsers);

app.use("/api/admin/sellers", adminSellers);

app.use("/api", reference);

app.use("/api", models);

app.use("/api/products", productCreate);

app.use("/api/seller/products", sellerProducts);

app.use((_req, _res, next) => {
  next(new AppError(404, "Route not found"));
});
app.use(errorHandler);

export default app;
