import { z } from "zod";

/**
 * Patient validation schemas
 */

const emergencyContactSchema = z
  .object({
    name: z.string().trim().max(100).optional(),
    phone: z.string().trim().optional(),
    relationship: z.string().trim().max(50).optional(),
  })
  .optional();

export const createPatientSchema = z
  .object({
    fullName: z
      .string({ required_error: "Full name is required" })
      .min(2, "Full name must be at least 2 characters")
      .max(150, "Full name cannot exceed 150 characters")
      .trim(),
    phone: z
      .string({ required_error: "Phone number is required" })
      .trim()
      .regex(
        /^(\+?256|0)?[7][0-9]{8}$/,
        "Please provide a valid Ugandan phone number (e.g. 0700123456 or +256700123456)"
      ),
    email: z
      .string()
      .email("Please provide a valid email address")
      .toLowerCase()
      .trim()
      .optional(),
    gender: z.enum(["male", "female", "other"], {
      errorMap: () => ({ message: "Gender must be male, female or other" }),
    }),
    dob: z
      .string({ required_error: "Date of birth is required" })
      .refine((val) => !isNaN(Date.parse(val)), {
        message: "Date of birth must be a valid date",
      }),
    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"])
      .optional()
      .default("unknown"),
    emergencyContact: emergencyContactSchema,
  })
  .strict();

export const updatePatientSchema = z
  .object({
    fullName: z
      .string()
      .min(2, "Full name must be at least 2 characters")
      .max(150, "Full name cannot exceed 150 characters")
      .trim()
      .optional(),
    phone: z
      .string()
      .trim()
      .regex(
        /^(\+?256|0)?[7][0-9]{8}$/,
        "Please provide a valid Ugandan phone number"
      )
      .optional(),
    email: z
      .string()
      .email("Please provide a valid email address")
      .toLowerCase()
      .trim()
      .optional()
      .nullable(),
    gender: z.enum(["male", "female", "other"]).optional(),
    dob: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: "Date of birth must be a valid date",
      })
      .optional(),
    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"])
      .optional(),
    emergencyContact: emergencyContactSchema,
    isActive: z.boolean().optional(),
  })
  .strict();

export const patientQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().optional(),
  })
  .strict();