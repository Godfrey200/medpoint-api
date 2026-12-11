import mongoose from "mongoose";

/**
 * Prescription Model
 * - Linked to Appointment, Doctor, Patient
 * - Contains one or more prescribed drugs with dosage + quantity
 * - Status: pending | dispensed | cancelled
 * - Stock reduction happens only when status becomes "dispensed"
 *   (or immediately on create if you choose that flow)
 */
const prescribedDrugSchema = new mongoose.Schema(
  {
    drugId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Drug",
      required: [true, "Drug is required"],
    },
    dosage: {
      type: String,
      required: [true, "Dosage is required"],
      trim: true,
      maxlength: [100, "Dosage cannot exceed 100 characters"],
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
  },
  { _id: false }
);

const prescriptionSchema = new mongoose.Schema(
  {
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: [true, "Appointment is required"],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Doctor is required"],
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: [true, "Patient is required"],
    },
    drugs: {
      type: [prescribedDrugSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: "At least one drug is required",
      },
    },
    status: {
      type: String,
      enum: {
        values: ["pending", "dispensed", "cancelled"],
        message: "Status must be pending, dispensed or cancelled",
      },
      default: "pending",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, "Notes cannot exceed 1000 characters"],
    },
    dispensedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // pharmacist or admin
    },
    dispensedAt: Date,
  },
  {
    timestamps: true,
  }
);

// Indexes
prescriptionSchema.index({ appointmentId: 1 });
prescriptionSchema.index({ doctorId: 1, createdAt: -1 });
prescriptionSchema.index({ patientId: 1, createdAt: -1 });
prescriptionSchema.index({ status: 1 });

const Prescription = mongoose.model("Prescription", prescriptionSchema);

export default Prescription;
