import { ZodError } from "zod";
import { ApiError } from "../utils/apiError.js";

export const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, "NOT_FOUND"));
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let code = "INTERNAL_SERVER_ERROR";
  let message = "Something went wrong";
  let details = null;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "Invalid request payload";
    details = err.flatten();
  } else if (err?.code === "P2002") {
    statusCode = 409;
    code = "CONFLICT";
    message = "A unique field already exists";
    details = err.meta;
  }

  res.status(statusCode).json({
    success: false,
    error: { code, message, details }
  });
};
