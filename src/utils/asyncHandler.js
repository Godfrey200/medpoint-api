/**
 * Higher-order function that wraps async route handlers.
 * Automatically catches rejected promises and forwards them to the central error middleware.
 * Controllers must NEVER contain try/catch blocks when using this wrapper.
 *
 * @param {Function} requestHandler - Async Express controller
 * @returns {Function} Express middleware
 */
const asyncHandler = (requestHandler) => {
  return (req, res, next) => {
    Promise.resolve(requestHandler(req, res, next)).catch((err) => next(err));
  };
};

export { asyncHandler };
