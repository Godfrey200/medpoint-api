import Patient from "../models/Patient.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { createAuditLog } from "../services/audit.service.js";
import logger from "../utils/logger.js";

/**
 * @desc    Create a new patient
 * @route   POST /api/v1/patients
 * @access  Private (Nurse, Admin)
 */
export const createPatient = asyncHandler(async (req, res) => {
  const { fullName, phone, email, gender, dob, bloodGroup, emergencyContact } =
    req.body;

  const existingPatient = await Patient.findOne({ phone });
  if (existingPatient) {
    throw new ApiError(400, "A patient with this phone number already exists");
  }

  const patient = await Patient.create({
    fullName,
    phone,
    email: email || undefined,
    gender,
    dob: new Date(dob),
    bloodGroup: bloodGroup || "unknown",
    emergencyContact,
    createdBy: req.user._id,
  });

  await patient.populate("createdBy", "name email role");

  // Audit log
  await createAuditLog({
    action: "PATIENT_CREATE",
    performedBy: req.user._id,
    resourceType: "Patient",
    resourceId: patient._id,
    metadata: { fullName: patient.fullName, phone: patient.phone },
    req,
  });

  logger.info("Patient created", {
    patientId: patient._id,
    createdBy: req.user._id,
    phone: patient.phone,
  });

  res
    .status(201)
    .json(new ApiResponse(201, patient, "Patient registered successfully"));
});

/**
 * @desc    Get all patients (with pagination + search)
 * @route   GET /api/v1/patients
 * @access  Private (Nurse, Admin, Doctor)
 */
export const getPatients = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search } = req.query;

  const query = { isActive: true };

  if (search) {
    query.$or = [
      { fullName: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [patients, total] = await Promise.all([
    Patient.find(query)
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Patient.countDocuments(query),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        patients,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      },
      "Patients fetched successfully"
    )
  );
});

/**
 * @desc    Get single patient by ID
 * @route   GET /api/v1/patients/:id
 * @access  Private (Nurse, Admin, Doctor)
 */
export const getPatientById = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id).populate(
    "createdBy",
    "name email role"
  );

  if (!patient || !patient.isActive) {
    throw new ApiError(404, "Patient not found");
  }

  res
    .status(200)
    .json(new ApiResponse(200, patient, "Patient fetched successfully"));
});

/**
 * @desc    Update patient
 * @route   PATCH /api/v1/patients/:id
 * @access  Private (Nurse, Admin)
 */
export const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);

  if (!patient || !patient.isActive) {
    throw new ApiError(404, "Patient not found");
  }

  if (req.body.phone && req.body.phone !== patient.phone) {
    const phoneExists = await Patient.findOne({ phone: req.body.phone });
    if (phoneExists) {
      throw new ApiError(400, "A patient with this phone number already exists");
    }
  }

  const allowedFields = [
    "fullName",
    "phone",
    "email",
    "gender",
    "dob",
    "bloodGroup",
    "emergencyContact",
    "isActive",
  ];

  const changes = {};

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      changes[field] = req.body[field];
      if (field === "dob") {
        patient[field] = new Date(req.body[field]);
      } else {
        patient[field] = req.body[field];
      }
    }
  });

  await patient.save();
  await patient.populate("createdBy", "name email role");

  // Audit log
  await createAuditLog({
    action: "PATIENT_UPDATE",
    performedBy: req.user._id,
    resourceType: "Patient",
    resourceId: patient._id,
    metadata: { updatedFields: Object.keys(changes) },
    req,
  });

  logger.info("Patient updated", {
    patientId: patient._id,
    updatedBy: req.user._id,
    fields: Object.keys(changes),
  });

  res
    .status(200)
    .json(new ApiResponse(200, patient, "Patient updated successfully"));
});

/**
 * @desc    Soft delete patient (set isActive = false)
 * @route   DELETE /api/v1/patients/:id
 * @access  Private (Admin only)
 */
export const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);

  if (!patient || !patient.isActive) {
    throw new ApiError(404, "Patient not found");
  }

  patient.isActive = false;
  await patient.save();

  // Audit log
  await createAuditLog({
    action: "PATIENT_DELETE",
    performedBy: req.user._id,
    resourceType: "Patient",
    resourceId: patient._id,
    metadata: { fullName: patient.fullName, phone: patient.phone },
    req,
  });

  logger.info("Patient deactivated", {
    patientId: patient._id,
    deletedBy: req.user._id,
  });

  res
    .status(200)
    .json(new ApiResponse(200, null, "Patient deactivated successfully"));
});
