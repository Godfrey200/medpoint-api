import mongoose from "mongoose";

/**
 * AuditLog Model
 * Tracks important actions for security and accountability.
 * We deliberately avoid storing sensitive medical details.
 */
const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      enum: [
        "PATIENT_CREATE",
        "PATIENT_UPDATE",
        "PATIENT_DELETE",
        "USER_LOGIN",
        "USER_REGISTER",
        "PASSWORD_RESET_REQUEST",
        "PASSWORD_RESET_SUCCESS",
      ],
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    resourceType: {
      type: String,
      enum: ["Patient", "User", "Appointment", "Prescription", "Drug"],
      required: true,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
    },
    // Minimal metadata only (never store passwords, full medical notes, etc.)
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Index for common queries
auditLogSchema.index({ performedBy: 1, createdAt: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

export default AuditLog;
