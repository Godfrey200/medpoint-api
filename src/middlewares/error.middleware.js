import { ApiError } from "../utils/ApiError.js";
import env from "../config/env.js";

/**
 * Central error handling middleware.
 * Must be registered last in the Express middleware stack.
 *
 * Rules (from Security Design):
 * - Never leak stack traces in production
 * - Return generic message for unexpected 500 errors
 * - Always use the standard error shape: { success: false, message, errors }
 */
const errorMiddleware = (err, req, res, next) => {
  let error = err;

  // If the error is not already an ApiError, convert it
  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || 500;
    const message =
      statusCode === 500 && env.NODE_ENV === "production"
        ? "Something went wrong"
        : error.message || "Something went wrong";

    error = new ApiError(statusCode, message, error.errors || [], err.stack);
  }

  // Log the real error server-side (never log passwords/tokens)
  if (env.NODE_ENV !== "test") {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    console.error(`Status: ${error.statusCode} | Message: ${error.message}`);
    if (error.stack && env.NODE_ENV === "development") {
      console.error(error.stack);
    }
  }

  const response = {
    success: false,
    message: error.message,
    errors: error.errors?.length ? error.errors : undefined,
    ...(env.NODE_ENV === "development" && { stack: error.stack }),
  };

  // Remove undefined fields
  Object.keys(response).forEach((key) => response[key] === undefined && delete response[key]);

  return res.status(error.statusCode).json(response);
};

export default errorMiddleware;
