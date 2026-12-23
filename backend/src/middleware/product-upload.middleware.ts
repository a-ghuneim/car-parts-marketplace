import type { RequestHandler } from "express";
import multer from "multer";
import { AppError } from "../errors/AppError.js";
import { parseProductData } from "../validators/products.validator.js";

const maxImageBytes = 5 * 1024 * 1024;
const readMultipart = multer({
  limits: { fileSize: maxImageBytes, files: 1, fields: 1, fieldSize: 32_768, parts: 3 },
}).single("image");

export const parseProductUpload: RequestHandler = (req, res, next) => {
  readMultipart(req, res, error => {
    if (!error) {
      next();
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
