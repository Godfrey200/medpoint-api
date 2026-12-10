import AuditLog from "../models/AuditLog.model.js";
import logger from "../utils/logger.js";

/**
 * Create an audit log entry.
 * This is fire-and-forget style – it should never block or crash the main request.
 *
 * @param {Object} params
 * @param {string} params.action
 * @param {string} params.performedBy - User ID
 * @param {string} params.resourceType
 * @param {string} [params.resourceId]
 * @param {Object} [params.metadata]
 * @param {Object} [params.req] - Express request (to extract IP & user-agent)
 */
export const createAuditLog = async ({
  action,
  performedBy,
  resourceType,
  resourceId = null,
  metadata = {},
  req = null,
}) => {
  try {
    const logData = {
      action,
      performedBy,
      resourceType,
      resourceId,
      metadata,
    };

    if (req) {
      logData.ipAddress = req.ip || req.headers["x-forwarded-for"] || req.connection?.remoteAddress;
      logData.userAgent = req.get("user-agent");
    }

    await AuditLog.create(logData);
  } catch (error) {
    // Never let audit logging break the main flow
    logger.error("Failed to create audit log", {
      action,
      error: error.message,
    });
  }
};
