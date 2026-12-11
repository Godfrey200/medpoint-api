import Appointment from "../models/Appointment.model.js";
import Patient from "../models/Patient.model.js";
import User from "../models/User.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { createAuditLog } from "../services/audit.service.js";
import { sendAppointmentConfirmation } from "../services/email.service.js";
import logger from "../utils/logger.js";

/**
 * Create a new appointment
 * - Validates patient and doctor exist
 * - Doctor must have role "doctor"
 * - Prevents double-booking via unique index
 * - Optionally attaches triageResult
 * - Sends confirmation email (non-blocking)
 */
export const createAppointment = asyncHandler(async (req, res) => {
  const { patientId, doctorId, date, timeSlot, notes, triageResult } = req.body;

  // Validate patient exists and is active
  const patient = await Patient.findOne({ _id: patientId, isActive: true });
  if (!patient) {
    throw new ApiError(404, "Patient not found or inactive");
  }

  // Validate doctor exists, is active, and has role "doctor"
  const doctor = await User.findOne({
    _id: doctorId,
    role: "doctor",
    isActive: true,
  });
  if (!doctor) {
    throw new ApiError(404, "Doctor not found or is not an active doctor");
  }

  // Normalize date to start of day (UTC) for consistent indexing
  const appointmentDate = new Date(date);
  appointmentDate.setUTCHours(0, 0, 0, 0);

  // Check for existing non-cancelled appointment (extra safety before unique index)
  const existing = await Appointment.findOne({
    doctorId,
    date: appointmentDate,
    timeSlot,
    status: { $ne: "cancelled" },
  });

  if (existing) {
    throw new ApiError(
      409,
      "This time slot is already booked for the selected doctor"
    );
  }

  const appointment = await Appointment.create({
    patientId,
    doctorId,
    date: appointmentDate,
    timeSlot,
    notes,
    triageResult,
    createdBy: req.user._id,
  });

  // Populate for response
  await appointment.populate([
    { path: "patientId", select: "fullName phone gender" },
    { path: "doctorId", select: "name email role" },
    { path: "createdBy", select: "name email role" },
  ]);

  // Fire-and-forget audit + email
  createAuditLog({
    action: "CREATE",
    resourceType: "Appointment",
    resourceId: appointment._id,
    performedBy: req.user._id,
    req,
    metadata: { patientId, doctorId, timeSlot },
  });

  // Send confirmation email if patient has email (currently we only have phone)
  // For now we log; later we can extend Patient with optional email
  logger.info("Appointment created", {
    appointmentId: appointment._id,
    patient: patient.fullName,
    doctor: doctor.name,
    timeSlot,
  });

  // Non-blocking email (placeholder until patient email is added)
  sendAppointmentConfirmation({
    patientName: patient.fullName,
    doctorName: doctor.name,
    date: appointmentDate.toISOString().split("T")[0],
    timeSlot,
    to: null, // no email on patient yet
  }).catch(() => {});

  res
    .status(201)
    .json(
      new ApiResponse(201, appointment, "Appointment booked successfully")
    );
});

/**
 * List appointments with filters + pagination
 */
export const getAppointments = asyncHandler(async (req, res) => {
  const { page, limit, status, doctorId, patientId, date } = req.query;

  const filter = {};

  if (status) filter.status = status;
  if (doctorId) filter.doctorId = doctorId;
  if (patientId) filter.patientId = patientId;
  if (date) {
    const d = new Date(date);
    d.setUTCHours(0, 0, 0, 0);
    filter.date = d;
  }

  // Doctors can only see their own appointments unless they are admin/nurse
  if (req.user.role === "doctor") {
    filter.doctorId = req.user._id;
  }

  const skip = (page - 1) * limit;

  const [appointments, total] = await Promise.all([
    Appointment.find(filter)
      .populate("patientId", "fullName phone gender")
      .populate("doctorId", "name email role")
      .populate("createdBy", "name email role")
      .sort({ date: 1, timeSlot: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Appointment.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        appointments,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
      "Appointments fetched successfully"
    )
  );
});

/**
 * Get single appointment
 */
export const getAppointmentById = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate("patientId", "fullName phone gender bloodGroup")
    .populate("doctorId", "name email role")
    .populate("createdBy", "name email role");

  if (!appointment) {
    throw new ApiError(404, "Appointment not found");
  }

  // Doctors can only view their own appointments
  if (
    req.user.role === "doctor" &&
    appointment.doctorId._id.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, "You can only view your own appointments");
  }

  res
    .status(200)
    .json(new ApiResponse(200, appointment, "Appointment fetched successfully"));
});

/**
 * Update appointment (status, notes, reschedule)
 */
export const updateAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    throw new ApiError(404, "Appointment not found");
  }

  // Doctors can only update their own appointments
  if (
    req.user.role === "doctor" &&
    appointment.doctorId.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, "You can only update your own appointments");
  }

  const { date, timeSlot, status, notes } = req.body;

  // If rescheduling, check for conflicts
  if (date || timeSlot) {
    const newDate = date
      ? (() => {
          const d = new Date(date);
          d.setUTCHours(0, 0, 0, 0);
          return d;
        })()
      : appointment.date;

    const newTimeSlot = timeSlot || appointment.timeSlot;

    const conflict = await Appointment.findOne({
      _id: { $ne: appointment._id },
      doctorId: appointment.doctorId,
      date: newDate,
      timeSlot: newTimeSlot,
      status: { $ne: "cancelled" },
    });

    if (conflict) {
      throw new ApiError(
        409,
        "The new time slot is already booked for this doctor"
      );
    }

    appointment.date = newDate;
    appointment.timeSlot = newTimeSlot;
  }

  if (status) appointment.status = status;
  if (notes !== undefined) appointment.notes = notes;

  await appointment.save();

  await appointment.populate([
    { path: "patientId", select: "fullName phone gender" },
    { path: "doctorId", select: "name email role" },
    { path: "createdBy", select: "name email role" },
  ]);

  createAuditLog({
    action: "UPDATE",
    resourceType: "Appointment",
    resourceId: appointment._id,
    performedBy: req.user._id,
    req,
    metadata: { status: appointment.status },
  });

  res
    .status(200)
    .json(new ApiResponse(200, appointment, "Appointment updated successfully"));
});

/**
 * Cancel appointment (soft – sets status to cancelled)
 */
export const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    throw new ApiError(404, "Appointment not found");
  }

  if (appointment.status === "cancelled") {
    throw new ApiError(400, "Appointment is already cancelled");
  }

  if (appointment.status === "completed") {
    throw new ApiError(400, "Cannot cancel a completed appointment");
  }

  // Doctors can only cancel their own
  if (
    req.user.role === "doctor" &&
    appointment.doctorId.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, "You can only cancel your own appointments");
  }

  appointment.status = "cancelled";
  await appointment.save();

  createAuditLog({
    action: "CANCEL",
    resourceType: "Appointment",
    resourceId: appointment._id,
    performedBy: req.user._id,
    req,
  });

  res
    .status(200)
    .json(new ApiResponse(200, null, "Appointment cancelled successfully"));
});
