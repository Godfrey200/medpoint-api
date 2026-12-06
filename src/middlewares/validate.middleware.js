import { ApiError } from "../utils/ApiError.js";

/**
 * Zod validation middleware factory.
 * Validates req.body, req.query or req.params against a Zod schema.
 * Rejects unknown fields (.strict()).
 *
 * @param {import("zod").ZodSchema} schema
 * @param {"body"|"query"|"params"} source
 */
export const validate = (schema, source = "body") => {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      // Support both Zod 3 formats (errors / issues)
      const zodErrors = result.error?.errors || result.error?.issues || [];

      const errors = zodErrors.map((err) => ({
        field: err.path?.join(".") || "unknown",
        message: err.message,
      }));

      throw new ApiError(400, "Validation failed", errors);
    }

    // Replace with parsed (and potentially transformed) data
    req[source] = result.data;
    next();
  };
};