import { Router } from "express";
import {
  createDrug,
  getDrugs,
  getDrugById,
  updateDrug,
  deleteDrug,
  adjustStock,
} from "../controllers/drug.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createDrugSchema,
  updateDrugSchema,
  drugQuerySchema,
  adjustStockSchema,
} from "../validations/drug.validation.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Drugs
 *   description: Drug inventory management
 */

/**
 * @swagger
 * /api/v1/drugs:
 *   post:
 *     summary: Add a new drug to inventory
 *     tags: [Drugs]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, category, quantity, price, expiryDate]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Amoxicillin 500mg
 *               category:
 *                 type: string
 *                 enum: [antibiotic, analgesic, antipyretic, antimalarial, antihistamine, antacid, vitamin, antihypertensive, antidiabetic, other]
 *               quantity:
 *                 type: integer
 *                 example: 100
 *               price:
 *                 type: number
 *                 example: 1500
 *               expiryDate:
 *                 type: string
 *                 format: date
 *                 example: "2027-06-30"
 *               lowStockThreshold:
 *                 type: integer
 *                 default: 10
 *               unit:
 *                 type: string
 *                 example: tablets
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Drug created
 *       400:
 *         description: Validation error or duplicate name
 */
router.post(
  "/",
  protect,
  authorize("admin", "pharmacist"),
  validate(createDrugSchema),
  createDrug
);

/**
 * @swagger
 * /api/v1/drugs:
 *   get:
 *     summary: List drugs (search, filter, pagination)
 *     tags: [Drugs]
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
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: lowStock
 *         schema: { type: string, enum: [true, false] }
 *     responses:
 *       200:
 *         description: List of drugs
 */
router.get(
  "/",
  protect,
  authorize("admin", "pharmacist", "doctor", "nurse"),
  validate(drugQuerySchema, "query"),
  getDrugs
);

/**
 * @swagger
 * /api/v1/drugs/{id}:
 *   get:
 *     summary: Get a single drug
 *     tags: [Drugs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Drug details
 *       404:
 *         description: Drug not found
 */
router.get(
  "/:id",
  protect,
  authorize("admin", "pharmacist", "doctor", "nurse"),
  getDrugById
);

/**
 * @swagger
 * /api/v1/drugs/{id}:
 *   patch:
 *     summary: Update drug details (not stock)
 *     tags: [Drugs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Drug updated
 */
router.patch(
  "/:id",
  protect,
  authorize("admin", "pharmacist"),
  validate(updateDrugSchema),
  updateDrug
);

/**
 * @swagger
 * /api/v1/drugs/{id}:
 *   delete:
 *     summary: Soft-delete a drug
 *     tags: [Drugs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Drug deactivated
 */
router.delete(
  "/:id",
  protect,
  authorize("admin", "pharmacist"),
  deleteDrug
);

/**
 * @swagger
 * /api/v1/drugs/{id}/stock:
 *   patch:
 *     summary: Adjust stock (restock or reduce)
 *     tags: [Drugs]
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
 *             required: [quantity]
 *             properties:
 *               quantity:
 *                 type: integer
 *                 description: Positive to restock, negative to reduce
 *                 example: 50
 *               reason:
 *                 type: string
 *                 example: New delivery received
 *     responses:
 *       200:
 *         description: Stock adjusted
 *       400:
 *         description: Insufficient stock
 */
router.patch(
  "/:id/stock",
  protect,
  authorize("admin", "pharmacist"),
  validate(adjustStockSchema),
  adjustStock
);

export default router;
