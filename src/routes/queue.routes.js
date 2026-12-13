import { Router } from "express";
import {
  addToQueue,
  getQueue,
  getQueueEntryById,
  updateQueueStatus,
  getNextInQueue,
} from "../controllers/queue.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  addToQueueSchema,
  updateQueueStatusSchema,
  queueQuerySchema,
} from "../validations/queue.validation.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Queue
 *   description: Clinic patient queue management
 */

/**
 * @swagger
 * /api/v1/queue:
 *   post:
 *     summary: Add a patient to the queue
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientId]
 *             properties:
 *               patientId:
 *                 type: string
 *               appointmentId:
 *                 type: string
 *               priority:
 *                 type: string
 *                 enum: [LOW, MEDIUM, HIGH]
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Patient added to queue
 *       400:
 *         description: Patient already in active queue
 */
router.post(
  "/",
  protect,
  authorize("admin", "nurse"),
  validate(addToQueueSchema),
  addToQueue
);

/**
 * @swagger
 * /api/v1/queue:
 *   get:
 *     summary: List queue entries
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [waiting, called, in-progress, completed, skipped, cancelled]
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *     responses:
 *       200:
 *         description: Queue list
 */
router.get(
  "/",
  protect,
  authorize("admin", "nurse", "doctor"),
  validate(queueQuerySchema, "query"),
  getQueue
);

/**
 * @swagger
 * /api/v1/queue/next:
 *   get:
 *     summary: Get the next patient to call (highest priority waiting)
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Next patient or null
 */
router.get(
  "/next",
  protect,
  authorize("admin", "nurse", "doctor"),
  getNextInQueue
);

/**
 * @swagger
 * /api/v1/queue/{id}:
 *   get:
 *     summary: Get a single queue entry
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Queue entry
 *       404:
 *         description: Not found
 */
router.get(
  "/:id",
  protect,
  authorize("admin", "nurse", "doctor"),
  getQueueEntryById
);

/**
 * @swagger
 * /api/v1/queue/{id}/status:
 *   patch:
 *     summary: Update queue status (call, start, complete, skip, cancel)
 *     tags: [Queue]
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
 *                 enum: [waiting, called, in-progress, completed, skipped, cancelled]
 *               doctorId:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
router.patch(
  "/:id/status",
  protect,
  authorize("admin", "nurse", "doctor"),
  validate(updateQueueStatusSchema),
  updateQueueStatus
);

export default router;
