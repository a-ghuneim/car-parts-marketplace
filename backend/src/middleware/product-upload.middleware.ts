import type { RequestHandler } from "express";
import multer from "multer";
import { AppError } from "../errors/AppError.js";
import { parseProductData } from "../validators/products.validator.js";

const parseImage = multer({
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, fieldSize: 32768, parts: 3 },
}).single("image");

export const parseProductUpload: RequestHandler = (req, res, next) => {
  parseImage(req, res, error => {
    next(error ? new AppError(error.code === "LIMIT_FILE_SIZE" ? 413 : 400, "Invalid multipart file or fields") : undefined);
  });
};

export const validateProductData: RequestHandler = (req, res, next) => {
  res.locals.body = parseProductData(req.body?.data);
  next();
};
