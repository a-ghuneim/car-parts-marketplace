import type { RequestHandler } from "express";
import multer from "multer";
import { AppError } from "../errors/AppError.js";
import {
  parseProductData,
  parseProductPatchData,
} from "../validators/products.validator.js";

const maxImageBytes = 5 * 1024 * 1024;
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const readMultipart = multer({
  limits: { fileSize: maxImageBytes, files: 1, fields: 1, fieldSize: 32_768, parts: 3 },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new AppError(415, "Upload a JPEG, PNG or WebP photograph"));
      return;
    }
    callback(null, true);
  },
}).single("image");

export const parseProductUpload: RequestHandler = (req, res, next) => {
  readMultipart(req, res, error => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof AppError) {
      next(error);
      return;
    }
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    next(new AppError(status, "Invalid multipart file or fields"));
  });
};

export const validateProductData: RequestHandler = (req, res, next) => {
  res.locals.body = parseProductData(req.body?.data);
  next();
};

export const validateProductPatchData: RequestHandler = (req, res, next) => {
  res.locals.body = parseProductPatchData(req.body?.data);
  next();
};
