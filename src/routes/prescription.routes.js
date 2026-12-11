import { Router } from "express";
import {
  createPrescription,
  getPrescriptions,
  getPrescriptionById,
  updatePrescriptionStatus,
} from "../controllers/prescription.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createPrescriptionSchema,
  updatePrescriptionStatusSchema,
  prescriptionQuerySchema,
} from "../validations/prescription.validation.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Prescriptions
 *   description: Prescription management and dispensing
 */

/**
 * @swagger
 * /api/v1/prescriptions:
 *   post:
 *     summary: Create a new prescription (reduces stock in a transaction)
 *     tags: [Prescriptions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [appointmentId, drugs]
 *             properties:
 *               appointmentId:
 *                 type: string
 *               drugs:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [drugId, dosage, quantity]
 *                   properties:
 *                     drugId:
 *                       type: string
 *                     dosage:
 *                       type: string
 *                       example: "1 tablet twice daily for 5 days"
 *                     quantity:
 *                       type: integer
 *                       example: 10
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Prescription created and stock reduced
 *       400:
 *         description: Insufficient stock or validation error
 *       403:
 *         description: Not allowed
 */
router.post(
  "/",
  protect,
  authorize("admin", "doctor"),
  validate(createPrescriptionSchema),
  createPrescription
);

/**
 * @swagger
 * /api/v1/prescriptions:
 *   get:
 *     summary: List prescriptions
 *     tags: [Prescriptions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, dispensed, cancelled] }
 *       - in: query
 *         name: patientId
 *         schema: { type: string }
 *       - in: query
 *         name: doctorId
 *         schema: { type: string }
 *       - in: query
 *         name: appointmentId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of prescriptions
 */
router.get(
  "/",
  protect,
  authorize("admin", "doctor", "pharmacist", "nurse"),
  validate(prescriptionQuerySchema, "query"),
  getPrescriptions
);

/**
 * @swagger
 * /api/v1/prescriptions/{id}:
 *   get:
 *     summary: Get a single prescription
 *     tags: [Prescriptions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Prescription details
 *       404:
 *         description: Not found
 */
router.get(
  "/:id",
  protect,
  authorize("admin", "doctor", "pharmacist", "nurse"),
  getPrescriptionById
);

/**
 * @swagger
 * /api/v1/prescriptions/{id}/status:
 *   patch:
 *     summary: Update prescription status (dispense or cancel)
 *     tags: [Prescriptions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pending, dispensed, cancelled]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
router.patch(
  "/:id/status",
  protect,
  authorize("admin", "doctor", "pharmacist"),
  validate(updatePrescriptionStatusSchema),
  updatePrescriptionStatus
);

export default router;
