import Queue from "../models/Queue.model.js";
import Patient from "../models/Patient.model.js";
import Appointment from "../models/Appointment.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { createAuditLog } from "../services/audit.service.js";
import { sendQueueCalledNotification } from "../services/email.service.js";
import logger from "../utils/logger.js";

/**
 * Generate the next ticket number for today
 */
const getNextTicketNumber = async () => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const lastEntry = await Queue.findOne({
    createdAt: { $gte: startOfDay },
  })
    .sort({ ticketNumber: -1 })
    .select("ticketNumber")
    .lean();

  return lastEntry ? lastEntry.ticketNumber + 1 : 1;
};

/**
 * Add patient to the queue
 * Access: Admin, Nurse
 */
export const addToQueue = asyncHandler(async (req, res) => {
  const { patientId, appointmentId, priority, notes } = req.body;

  // Validate patient
  const patient = await Patient.findOne({ _id: patientId, isActive: true });
  if (!patient) {
    throw new ApiError(404, "Patient not found or inactive");
  }

  // Prevent duplicate active queue entry for same patient
  const existing = await Queue.findOne({
    patientId,
    status: { $in: ["waiting", "called", "in-progress"] },
  });

  if (existing) {
    throw new ApiError(
      400,
      "Patient is already in the active queue (waiting/called/in-progress)"
    );
  }

  let doctorId = null;
  let finalPriority = priority || "MEDIUM";

  // If linked to appointment, validate and pull doctor + optional triage priority
  if (appointmentId) {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      throw new ApiError(404, "Appointment not found");
    }
    if (appointment.patientId.toString() !== patientId) {
      throw new ApiError(400, "Appointment does not belong to this patient");
    }
    if (appointment.status === "cancelled") {
      throw new ApiError(400, "Cannot queue a cancelled appointment");
    }

    doctorId = appointment.doctorId;

    // Prefer triage urgency if present
    if (appointment.triageResult?.urgency) {
      finalPriority = appointment.triageResult.urgency;
    }
  }

  const ticketNumber = await getNextTicketNumber();

  const queueEntry = await Queue.create({
    patientId,
    appointmentId: appointmentId || null,
    doctorId,
    ticketNumber,
    priority: finalPriority,
    notes,
    createdBy: req.user._id,
  });

  await queueEntry.populate([
    { path: "patientId", select: "fullName phone gender" },
    { path: "appointmentId", select: "date timeSlot status" },
    { path: "doctorId", select: "name email role" },
    { path: "createdBy", select: "name email role" },
  ]);

  createAuditLog({
    action: "CREATE",
    resourceType: "Queue",
    resourceId: queueEntry._id,
    performedBy: req.user._id,
    req,
    metadata: { ticketNumber, priority: finalPriority },
  });

  logger.info("Patient added to queue", {
    ticketNumber,
    patientId,
    priority: finalPriority,
  });

  res
    .status(201)
    .json(new ApiResponse(201, queueEntry, "Patient added to queue successfully"));
});

/**
 * List queue entries (with filters)
 * Default sort: priority DESC (HIGH first), then ticketNumber ASC
 */
export const getQueue = asyncHandler(async (req, res) => {
  const { page, limit, status, priority, doctorId, patientId } = req.query;

  const filter = {};

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (doctorId) filter.doctorId = doctorId;
  if (patientId) filter.patientId = patientId;

  // Doctors only see entries assigned to them or unassigned waiting patients
  if (req.user.role === "doctor") {
    filter.$or = [
      { doctorId: req.user._id },
      { doctorId: null, status: "waiting" },
    ];
  }

  const skip = (page - 1) * limit;

  // Priority order: HIGH=3, MEDIUM=2, LOW=1
  const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };

  const [entries, total] = await Promise.all([
    Queue.find(filter)
      .populate("patientId", "fullName phone gender")
      .populate("appointmentId", "date timeSlot status")
      .populate("doctorId", "name email role")
      .populate("createdBy", "name email role")
      .sort({ createdAt: 1 }) // stable order, we re-sort in memory by priority
      .skip(skip)
      .limit(limit)
      .lean(),
    Queue.countDocuments(filter),
  ]);

  // Sort: active statuses first by priority, then ticket number
  entries.sort((a, b) => {
    const statusWeight = (s) =>
      ["waiting", "called", "in-progress"].includes(s) ? 0 : 1;
    if (statusWeight(a.status) !== statusWeight(b.status)) {
      return statusWeight(a.status) - statusWeight(b.status);
    }
    const pDiff =
      (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
    if (pDiff !== 0) return pDiff;
    return a.ticketNumber - b.ticketNumber;
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        queue: entries,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
      "Queue fetched successfully"
    )
  );
});

/**
 * Get single queue entry
 */
export const getQueueEntryById = asyncHandler(async (req, res) => {
  const entry = await Queue.findById(req.params.id)
    .populate("patientId", "fullName phone gender bloodGroup")
    .populate("appointmentId", "date timeSlot status triageResult")
    .populate("doctorId", "name email role")
    .populate("createdBy", "name email role");

  if (!entry) {
    throw new ApiError(404, "Queue entry not found");
  }

  res
    .status(200)
    .json(new ApiResponse(200, entry, "Queue entry fetched successfully"));
});

/**
 * Update queue status (call, start, complete, skip, cancel)
 * Access: Admin, Nurse, Doctor
 */
export const updateQueueStatus = asyncHandler(async (req, res) => {
  const { status, doctorId, notes } = req.body;

  const entry = await Queue.findById(req.params.id);

  if (!entry) {
    throw new ApiError(404, "Queue entry not found");
  }

  // Prevent invalid transitions from terminal states
  if (["completed", "cancelled"].includes(entry.status)) {
    throw new ApiError(
      400,
      `Cannot update a queue entry that is already ${entry.status}`
    );
  }

  // Assign doctor when calling or starting
  if (["called", "in-progress"].includes(status)) {
    if (doctorId) {
      entry.doctorId = doctorId;
    } else if (req.user.role === "doctor") {
      entry.doctorId = req.user._id;
    }

    if (!entry.doctorId) {
      throw new ApiError(
        400,
        "A doctor must be assigned when calling or starting consultation"
      );
    }

    if (status === "called" && !entry.calledAt) {
      entry.calledAt = new Date();
    }
  }

  if (status === "completed") {
    entry.completedAt = new Date();
  }

  entry.status = status;
  if (notes !== undefined) entry.notes = notes;

  await entry.save();

  await entry.populate([
    { path: "patientId", select: "fullName phone email gender" },
    { path: "appointmentId", select: "date timeSlot status" },
    { path: "doctorId", select: "name email role" },
    { path: "createdBy", select: "name email role" },
  ]);

  createAuditLog({
    action: "UPDATE_STATUS",
    resourceType: "Queue",
    resourceId: entry._id,
    performedBy: req.user._id,
    req,
    metadata: { newStatus: status, ticketNumber: entry.ticketNumber },
  });

  // Notify patient when called (non-blocking)
  if (status === "called" && entry.patientId?.email) {
    sendQueueCalledNotification({
      to: entry.patientId.email,
      patientName: entry.patientId.fullName,
      ticketNumber: entry.ticketNumber,
      doctorName: entry.doctorId?.name || null,
    }).catch(() => {});
  }

  res
    .status(200)
    .json(new ApiResponse(200, entry, "Queue status updated successfully"));
});

/**
 * Get the next patient to call (highest priority waiting)
 * Useful for doctor/nurse "Call Next" button
 */
export const getNextInQueue = asyncHandler(async (req, res) => {
  const filter = { status: "waiting" };

  if (req.user.role === "doctor") {
    filter.$or = [{ doctorId: req.user._id }, { doctorId: null }];
  }

  const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };

  const waiting = await Queue.find(filter)
    .populate("patientId", "fullName phone gender")
    .populate("appointmentId", "date timeSlot")
    .populate("doctorId", "name email")
    .lean();

  if (waiting.length === 0) {
    return res
      .status(200)
      .json(new ApiResponse(200, null, "No patients currently waiting"));
  }

  waiting.sort((a, b) => {
    const pDiff =
      (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
    if (pDiff !== 0) return pDiff;
    return a.ticketNumber - b.ticketNumber;
  });

  res
    .status(200)
    .json(
      new ApiResponse(200, waiting[0], "Next patient in queue retrieved")
    );
});
