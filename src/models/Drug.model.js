import mongoose from "mongoose";

/**
 * Drug Model – Inventory
 * - quantity is the current stock level
 * - lowStockThreshold defaults to 10
 * - isActive used for soft-delete
 * - Never allow negative quantity (enforced in controller + transaction later)
 */
const drugSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Drug name is required"],
      trim: true,
      minlength: [2, "Drug name must be at least 2 characters"],
      maxlength: [150, "Drug name cannot exceed 150 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      enum: {
        values: [
          "antibiotic",
          "analgesic",
          "antipyretic",
          "antimalarial",
          "antihistamine",
          "antacid",
          "vitamin",
          "antihypertensive",
          "antidiabetic",
          "other",
        ],
        message: "Invalid drug category",
      },
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [0, "Quantity cannot be negative"],
      default: 0,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    expiryDate: {
      type: Date,
      required: [true, "Expiry date is required"],
    },
    lowStockThreshold: {
      type: Number,
      default: 10,
      min: [0, "Low stock threshold cannot be negative"],
    },
    unit: {
      type: String,
      default: "tablets",
      trim: true,
      maxlength: [30, "Unit cannot exceed 30 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    isActive: {
      type: Boolean,
      default: true,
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

// Indexes for search & filtering
drugSchema.index({ name: "text", category: 1 });
drugSchema.index({ quantity: 1 });
drugSchema.index({ expiryDate: 1 });
drugSchema.index({ isActive: 1 });

// Virtual: isLowStock
drugSchema.virtual("isLowStock").get(function () {
  return this.quantity <= this.lowStockThreshold;
});

// Ensure virtuals are included in JSON
drugSchema.set("toJSON", { virtuals: true });
drugSchema.set("toObject", { virtuals: true });

const Drug = mongoose.model("Drug", drugSchema);

export default Drug;
