import mongoose from "mongoose";

/**
 * Patient Model
 * - phone is unique
 * - createdBy references the User (nurse/admin) who registered the patient
 * - Never store sensitive medical history here (that belongs to appointments/prescriptions)
 */
const patientSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [150, "Full name cannot exceed 150 characters"],
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      unique: true,
      trim: true,
      // Supports common East African formats (e.g. 0700123456, +256700123456)
      match: [
        /^(\+?256|0)?[7][0-9]{8}$/,
        "Please provide a valid Ugandan phone number",
      ],
    },
    
    // Optional – enables appointment, queue and prescription email notifications
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email address",
      ],
    },
    gender: {
      type: String,
      enum: {
        values: ["male", "female", "other"],
        message: "Gender must be male, female or other",
      },
      required: [true, "Gender is required"],
    },
    dob: {
      type: Date,
      required: [true, "Date of birth is required"],
    },
    bloodGroup: {
      type: String,
      enum: {
        values: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"],
        message: "Invalid blood group",
      },
      default: "unknown",
    },
    emergencyContact: {
      name: {
        type: String,
        trim: true,
        maxlength: [100, "Emergency contact name cannot exceed 100 characters"],
      },
      phone: {
        type: String,
        trim: true,
      },
      relationship: {
        type: String,
        trim: true,
        maxlength: [50, "Relationship cannot exceed 50 characters"],
      },
    },
    // Who registered this patient (Nurse or Admin)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "createdBy is required"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast phone lookups (unique already creates one)
// Additional compound index can be added later if needed
patientSchema.index({ fullName: "text", phone: "text" }); // for search

const Patient = mongoose.model("Patient", patientSchema);

export default Patient;