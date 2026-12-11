import mongoose from "mongoose";

/**
 * Appointment Model
 * - Prevents double-booking via unique compound index on doctor + date + timeSlot
 * - Status: booked | completed | cancelled | no-show
 * - Optional triageResult (from GROQ)
 * - createdBy tracks who booked the appointment
 */
const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: [true, "Patient is required"],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Doctor is required"],
    },
    date: {
      type: Date,
      required: [true, "Appointment date is required"],
    },
    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
      trim: true,
      // e.g. "09:00-09:30", "14:00-14:30"
      match: [
        /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/,
        "Time slot must be in format HH:MM-HH:MM (24h)",
      ],
    },
    status: {
      type: String,
      enum: {
        values: ["booked", "completed", "cancelled", "no-show"],
        message: "Status must be booked, completed, cancelled or no-show",
      },
      default: "booked",
    },
    triageResult: {
      urgency: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH"],
      },
      suggestedDepartment: String,
      summary: String,
      questionsForDoctor: [String],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, "Notes cannot exceed 1000 characters"],
    },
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

// Critical: prevent double-booking the same doctor at the same date + timeSlot
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  { unique: true, partialFilterExpression: { status: { $ne: "cancelled" } } }
);

// Helpful indexes for listing
appointmentSchema.index({ patientId: 1, date: -1 });
appointmentSchema.index({ doctorId: 1, date: 1 });
appointmentSchema.index({ status: 1 });

const Appointment = mongoose.model("Appointment", appointmentSchema);

export default Appointment;
