import mongoose from "mongoose";
import Prescription from "../models/Prescription.model.js";
import Appointment from "../models/Appointment.model.js";
import Drug from "../models/Drug.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { createAuditLog } from "../services/audit.service.js";
import {
  sendLowStockAlert,
  sendPrescriptionDispensedNotification,
} from "../services/email.service.js";
import logger from "../utils/logger.js";

/**
 * Create a new prescription
 * - Only Doctor or Admin
 * - Validates appointment belongs to the doctor (unless admin)
 * - Validates all drugs exist and have enough stock
 * - Uses MongoDB transaction: create prescription + reduce stock atomically
 */
export const createPrescription = asyncHandler(async (req, res) => {
  const { appointmentId, drugs, notes } = req.body;

  // 1. Validate appointment
  const appointment = await Appointment.findById(appointmentId)
    .populate("patientId", "fullName phone")
    .populate("doctorId", "name email role");

  if (!appointment) {
    throw new ApiError(404, "Appointment not found");
  }

  if (appointment.status === "cancelled") {
    throw new ApiError(400, "Cannot prescribe for a cancelled appointment");
  }

  // Doctors can only prescribe for their own appointments
  if (
    req.user.role === "doctor" &&
    appointment.doctorId._id.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, "You can only create prescriptions for your own appointments");
  }

  // 2. Start transaction
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 3. Validate each drug and check stock
    const drugUpdates = [];

    for (const item of drugs) {
      const drug = await Drug.findOne({
        _id: item.drugId,
        isActive: true,
      }).session(session);

      if (!drug) {
        throw new ApiError(404, `Drug not found: ${item.drugId}`);
      }

      if (drug.quantity < item.quantity) {
        throw new ApiError(
          400,
          `Insufficient stock for ${drug.name}. Available: ${drug.quantity}, Requested: ${item.quantity}`
        );
      }

      // Prepare stock reduction
      drug.quantity -= item.quantity;
      drugUpdates.push(drug);
    }

    // 4. Create prescription
    const [prescription] = await Prescription.create(
      [
        {
          appointmentId,
          doctorId: appointment.doctorId._id,
          patientId: appointment.patientId._id,
          drugs,
          notes,
          status: "pending",
        },
      ],
      { session }
    );

    // 5. Save all stock reductions
    for (const drug of drugUpdates) {
      await drug.save({ session });
    }

    // 6. Commit transaction
    await session.commitTransaction();

    // 7. Populate for response
    await prescription.populate([
      { path: "appointmentId", select: "date timeSlot status" },
      { path: "doctorId", select: "name email role" },
      { path: "patientId", select: "fullName phone gender" },
      { path: "drugs.drugId", select: "name category unit price" },
    ]);

    // 8. Audit + low-stock checks (outside transaction)
    createAuditLog({
      action: "CREATE",
      resourceType: "Prescription",
      resourceId: prescription._id,
      performedBy: req.user._id,
      req,
      metadata: {
        appointmentId,
        drugCount: drugs.length,
      },
    });

    // Trigger low-stock alerts if any drug is now low
    for (const drug of drugUpdates) {
      if (drug.quantity <= drug.lowStockThreshold) {
        sendLowStockAlert(drug).catch(() => {});
      }
    }

    logger.info("Prescription created", {
      prescriptionId: prescription._id,
      doctorId: req.user._id,
    });

    res
      .status(201)
      .json(
        new ApiResponse(201, prescription, "Prescription created successfully")
      );
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});

/**
 * List prescriptions with filters + pagination
 */
export const getPrescriptions = asyncHandler(async (req, res) => {
  const { page, limit, status, patientId, doctorId, appointmentId } = req.query;

  const filter = {};

  if (status) filter.status = status;
  if (patientId) filter.patientId = patientId;
  if (appointmentId) filter.appointmentId = appointmentId;

  // Doctors only see their own prescriptions
  if (req.user.role === "doctor") {
    filter.doctorId = req.user._id;
  } else if (doctorId) {
    filter.doctorId = doctorId;
  }

  const skip = (page - 1) * limit;

  const [prescriptions, total] = await Promise.all([
    Prescription.find(filter)
      .populate("appointmentId", "date timeSlot status")
      .populate("doctorId", "name email role")
      .populate("patientId", "fullName phone gender")
      .populate("drugs.drugId", "name category unit price")
      .populate("dispensedBy", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Prescription.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        prescriptions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
      "Prescriptions fetched successfully"
    )
  );
});

/**
 * Get single prescription
 */
export const getPrescriptionById = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id)
    .populate("appointmentId", "date timeSlot status")
    .populate("doctorId", "name email role")
    .populate("patientId", "fullName phone gender bloodGroup")
    .populate("drugs.drugId", "name category unit price quantity")
    .populate("dispensedBy", "name email role");

  if (!prescription) {
    throw new ApiError(404, "Prescription not found");
  }

  // Doctors can only view their own
  if (
    req.user.role === "doctor" &&
    prescription.doctorId._id.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, "You can only view your own prescriptions");
  }

  res
    .status(200)
    .json(
      new ApiResponse(200, prescription, "Prescription fetched successfully")
    );
});

/**
 * Update prescription status (mainly for dispensing or cancelling)
 * - Pharmacist / Admin can mark as dispensed
 * - Doctor / Admin can cancel (only if still pending)
 * - Stock was already reduced at creation time
 */
export const updatePrescriptionStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;

  const prescription = await Prescription.findById(req.params.id);

  if (!prescription) {
    throw new ApiError(404, "Prescription not found");
  }

  // Business rules
  if (prescription.status === "cancelled") {
    throw new ApiError(400, "Cannot update a cancelled prescription");
  }

  if (prescription.status === "dispensed" && status !== "dispensed") {
    throw new ApiError(400, "Cannot change status of an already dispensed prescription");
  }

  // Role checks
  if (status === "dispensed") {
    if (!["admin", "pharmacist"].includes(req.user.role)) {
      throw new ApiError(403, "Only pharmacist or admin can mark as dispensed");
    }
    prescription.dispensedBy = req.user._id;
    prescription.dispensedAt = new Date();
  }

  if (status === "cancelled") {
    if (
      req.user.role === "doctor" &&
      prescription.doctorId.toString() !== req.user._id.toString()
    ) {
      throw new ApiError(403, "You can only cancel your own prescriptions");
    }
    // Note: We do NOT automatically restore stock on cancel.
    // That would require another transaction and careful policy decision.
  }

  prescription.status = status;
  if (notes !== undefined) prescription.notes = notes;

  await prescription.save();

  await prescription.populate([
    { path: "appointmentId", select: "date timeSlot status" },
    { path: "doctorId", select: "name email role" },
    { path: "patientId", select: "fullName phone email" },
    { path: "drugs.drugId", select: "name category unit" },
    { path: "dispensedBy", select: "name email role" },
  ]);

  createAuditLog({
    action: "UPDATE_STATUS",
    resourceType: "Prescription",
    resourceId: prescription._id,
    performedBy: req.user._id,
    req,
    metadata: { newStatus: status },
  });

  // Notify patient when prescription is dispensed (non-blocking)
  if (status === "dispensed" && prescription.patientId?.email) {
    const drugNames = (prescription.drugs || [])
      .map((d) => d.drugId?.name)
      .filter(Boolean);

    sendPrescriptionDispensedNotification({
      to: prescription.patientId.email,
      patientName: prescription.patientId.fullName,
      drugNames,
    }).catch(() => {});
  }

  res
    .status(200)
    .json(
      new ApiResponse(200, prescription, "Prescription status updated successfully")
    );
});
