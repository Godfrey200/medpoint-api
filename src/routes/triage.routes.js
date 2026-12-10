import { Router } from "express";
import { performTriage } from "../controllers/triage.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { triageSchema } from "../validations/triage.validation.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Triage
 *   description: AI-powered symptom triage using GROQ
 */

/**
 * @swagger
 * /api/v1/triage:
 *   post:
 *     summary: Perform AI symptom triage
 *     description: |
 *       Sends anonymized data (symptoms, age, gender only) to GROQ AI.
 *       Returns urgency level, suggested department, summary and questions for the doctor.
 *       Never send patient name or phone number.
 *     tags: [Triage]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [symptoms, age, gender]
 *             properties:
 *               symptoms:
 *                 type: string
 *                 example: "High fever, severe headache, and neck stiffness for 2 days"
 *               age:
 *                 type: integer
 *                 example: 28
 *               gender:
 *                 type: string
 *                 enum: [male, female, other]
 *                 example: female
 *     responses:
 *       200:
 *         description: Triage assessment completed
 *       400:
 *         description: Validation error
 *       401:
 *         description: Not authenticated
 *       403:
 *         description: Insufficient role
 */
router.post(
  "/",
  protect,
  authorize("admin", "nurse", "doctor"),
  validate(triageSchema),
  performTriage
);

export default router;
