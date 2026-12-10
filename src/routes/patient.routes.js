import { Router } from "express";
import {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
} from "../controllers/patient.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createPatientSchema,
  updatePatientSchema,
  patientQuerySchema,
} from "../validations/patient.validation.js";

const router = Router();

/**
 * All patient routes require authentication
 */
router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Patients
 *   description: Patient management endpoints
 */

/**
 * @swagger
 * /api/v1/patients:
 *   post:
 *     summary: Register a new patient
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, phone, gender, dob]
 *             properties:
 *               fullName:
 *                 type: string
 *                 example: Nakato Grace
 *               phone:
 *                 type: string
 *                 example: "0700123456"
 *               gender:
 *                 type: string
 *                 enum: [male, female, other]
 *               dob:
 *                 type: string
 *                 format: date
 *                 example: "1995-06-15"
 *               bloodGroup:
 *                 type: string
 *                 enum: [A+, A-, B+, B-, AB+, AB-, O+, O-, unknown]
 *               emergencyContact:
 *                 type: object
 *                 properties:
 *                   name:
 *                     type: string
 *                   phone:
 *                     type: string
 *                   relationship:
 *                     type: string
 *     responses:
 *       201:
 *         description: Patient registered successfully
 *       400:
 *         description: Validation error or phone already exists
 *       401:
 *         description: Not authenticated
 *       403:
 *         description: Insufficient permissions
 */
router.post(
  "/",
  authorize("admin", "nurse"),
  validate(createPatientSchema),
  createPatient
);

/**
 * @swagger
 * /api/v1/patients:
 *   get:
 *     summary: Get all patients (paginated + search)
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by name or phone
 *     responses:
 *       200:
 *         description: List of patients
 */
router.get(
  "/",
  authorize("admin", "nurse", "doctor"),
  validate(patientQuerySchema, "query"),
  getPatients
);

/**
 * @swagger
 * /api/v1/patients/{id}:
 *   get:
 *     summary: Get a single patient by ID
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Patient details
 *       404:
 *         description: Patient not found
 */
router.get(
  "/:id",
  authorize("admin", "nurse", "doctor"),
  getPatientById
);

/**
 * @swagger
 * /api/v1/patients/{id}:
 *   patch:
 *     summary: Update a patient
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fullName:
 *                 type: string
 *               phone:
 *                 type: string
 *               gender:
 *                 type: string
 *               dob:
 *                 type: string
 *               bloodGroup:
 *                 type: string
 *               emergencyContact:
 *                 type: object
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Patient updated successfully
 *       404:
 *         description: Patient not found
 */
router.patch(
  "/:id",
  authorize("admin", "nurse"),
  validate(updatePatientSchema),
  updatePatient
);

/**
 * @swagger
 * /api/v1/patients/{id}:
 *   delete:
 *     summary: Soft delete a patient (Admin only)
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Patient deactivated successfully
 *       403:
 *         description: Only Admin can delete patients
 *       404:
 *         description: Patient not found
 */
router.delete(
  "/:id",
  authorize("admin"),
  deletePatient
);

export default router;
