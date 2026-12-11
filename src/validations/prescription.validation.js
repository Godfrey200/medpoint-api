import { z } from "zod";

const objectId = z
  .string({ required_error: "ID is required" })
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const prescribedDrugSchema = z.object({
  drugId: objectId,
  dosage: z
    .string({ required_error: "Dosage is required" })
    .min(1, "Dosage is required")
    .max(100, "Dosage cannot exceed 100 characters")
    .trim(),
  quantity: z
    .number({ required_error: "Quantity is required" })
    .int("Quantity must be an integer")
    .min(1, "Quantity must be at least 1"),
});

export const createPrescriptionSchema = z
  .object({
    appointmentId: objectId,
    drugs: z
      .array(prescribedDrugSchema)
      .min(1, "At least one drug is required"),
    notes: z.string().max(1000).trim().optional(),
  })
  .strict();

export const updatePrescriptionStatusSchema = z
  .object({
    status: z.enum(["pending", "dispensed", "cancelled"], {
      errorMap: () => ({
        message: "Status must be pending, dispensed or cancelled",
      }),
    }),
    notes: z.string().max(1000).trim().optional(),
  })
  .strict();

export const prescriptionQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z.enum(["pending", "dispensed", "cancelled"]).optional(),
    patientId: objectId.optional(),
    doctorId: objectId.optional(),
    appointmentId: objectId.optional(),
  })
  .strict();
