import { z } from "zod";

const objectId = z
  .string({ required_error: "ID is required" })
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const categories = [
  "antibiotic",
  "analgesic",
  "antipyretic",
  "antimalarial",
  "antihistamine",
  "antacid",
  "vitamin",
  "antihypertensive",
  "antidiabetic",
  "other",
];

export const createDrugSchema = z
  .object({
    name: z
      .string({ required_error: "Drug name is required" })
      .min(2, "Drug name must be at least 2 characters")
      .max(150, "Drug name cannot exceed 150 characters")
      .trim(),
    category: z.enum(categories, {
      errorMap: () => ({
        message: `Category must be one of: ${categories.join(", ")}`,
      }),
    }),
    quantity: z
      .number({ required_error: "Quantity is required" })
      .int("Quantity must be an integer")
      .min(0, "Quantity cannot be negative"),
    price: z
      .number({ required_error: "Price is required" })
      .min(0, "Price cannot be negative"),
    expiryDate: z
      .string({ required_error: "Expiry date is required" })
      .refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid expiry date. Use YYYY-MM-DD",
      })
      .refine((val) => new Date(val) > new Date(), {
        message: "Expiry date must be in the future",
      }),
    lowStockThreshold: z.number().int().min(0).optional().default(10),
    unit: z.string().max(30).trim().optional().default("tablets"),
    description: z.string().max(500).trim().optional(),
  })
  .strict();

export const updateDrugSchema = z
  .object({
    name: z.string().min(2).max(150).trim().optional(),
    category: z.enum(categories).optional(),
    quantity: z.number().int().min(0).optional(),
    price: z.number().min(0).optional(),
    expiryDate: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid expiry date",
      })
      .optional(),
    lowStockThreshold: z.number().int().min(0).optional(),
    unit: z.string().max(30).trim().optional(),
    description: z.string().max(500).trim().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const drugQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    search: z.string().trim().optional(),
    category: z.enum(categories).optional(),
    lowStock: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => v === "true"),
  })
  .strict();

export const adjustStockSchema = z
  .object({
    quantity: z
      .number({ required_error: "Quantity is required" })
      .int("Quantity must be an integer"),
    reason: z.string().max(200).trim().optional(),
  })
  .strict();
