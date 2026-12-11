import { Router } from "express";
import {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  cancelAppointment,
} from "../controllers/appointment.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createAppointmentSchema,
  updateAppointmentSchema,
  appointmentQuerySchema,
} from "../validations/appointment.validation.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Appointments
 *   description: Appointment booking and management
 */

/**
 * @swagger
 * /api/v1/appointments:
 *   post:
 *     summary: Book a new appointment
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientId, doctorId, date, timeSlot]
 *             properties:
 *               patientId:
 *                 type: string
 *               doctorId:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-15"
 *               timeSlot:
 *                 type: string
 *                 example: "09:00-09:30"
 *               notes:
 *                 type: string
 *               triageResult:
 *                 type: object
 *     responses:
 *       201:
 *         description: Appointment booked successfully
 *       409:
 *         description: Time slot already booked
 */
router.post(
  "/",
  protect,
  authorize("admin", "nurse", "doctor"),
  validate(createAppointmentSchema),
  createAppointment
);

/**
 * @swagger
 * /api/v1/appointments:
 *   get:
 *     summary: List appointments (with filters & pagination)
 *     tags: [Appointments]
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
 *         name: status
 *         schema:
 *           type: string
 *           enum: [booked, completed, cancelled, no-show]
 *       - in: query
 *         name: doctorId
 *         schema:
 *           type: string
 *       - in: query
 *         name: patientId
 *         schema:
 *           type: string
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: List of appointments
 */
router.get(
  "/",
  protect,
  authorize("admin", "nurse", "doctor"),
  validate(appointmentQuerySchema, "query"),
  getAppointments
);

/**
 * @swagger
 * /api/v1/appointments/{id}:
 *   get:
 *     summary: Get a single appointment
 *     tags: [Appointments]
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
 *         description: Appointment details
 *       404:
 *         description: Appointment not found
 */
router.get(
  "/:id",
  protect,
  authorize("admin", "nurse", "doctor"),
  getAppointmentById
);

/**
 * @swagger
 * /api/v1/appointments/{id}:
 *   patch:
 *     summary: Update appointment (status, notes, reschedule)
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *               timeSlot:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [booked, completed, cancelled, no-show]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Appointment updated
 *       409:
 *         description: New time slot conflict
 */
router.patch(
  "/:id",
  protect,
  authorize("admin", "nurse", "doctor"),
  validate(updateAppointmentSchema),
  updateAppointment
);

/**
 * @swagger
 * /api/v1/appointments/{id}/cancel:
 *   patch:
 *     summary: Cancel an appointment
 *     tags: [Appointments]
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
 *         description: Appointment cancelled
 */
router.patch(
  "/:id/cancel",
  protect,
  authorize("admin", "nurse", "doctor"),
  cancelAppointment
);

export default router;
