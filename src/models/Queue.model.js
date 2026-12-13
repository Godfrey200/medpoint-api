import mongoose from "mongoose";

/**
 * Queue Entry – Clinic waiting list
 * - Can be linked to an existing appointment (optional)
 * - Priority derived from triage urgency (HIGH > MEDIUM > LOW)
 * - Status flow: waiting → called → in-progress → completed
 *                or skipped / cancelled
 */
const queueSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: [true, "Patient is required"],
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null, // assigned when called or when linked to appointment
    },
    ticketNumber: {
      type: Number,
      required: true,
    },
    priority: {
      type: String,
      enum: {
        values: ["LOW", "MEDIUM", "HIGH"],
        message: "Priority must be LOW, MEDIUM or HIGH",
      },
      default: "MEDIUM",
    },
    status: {
      type: String,
      enum: {
        values: [
          "waiting",
          "called",
          "in-progress",
          "completed",
          "skipped",
          "cancelled",
        ],
        message: "Invalid queue status",
      },
      default: "waiting",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
    },
    calledAt: Date,
    completedAt: Date,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queue operations
queueSchema.index({ status: 1, priority: -1, ticketNumber: 1 });
queueSchema.index({ patientId: 1, createdAt: -1 });
queueSchema.index({ doctorId: 1, status: 1 });
queueSchema.index({ ticketNumber: 1 });

const Queue = mongoose.model("Queue", queueSchema);

export default Queue;
