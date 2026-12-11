import { z } from "zod";

const objectId = z
  .string({ required_error: "ID is required" })
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const timeSlotRegex = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;

export const createAppointmentSchema = z
  .object({
    patientId: objectId,
    doctorId: objectId,
    date: z
      .string({ required_error: "Date is required" })
      .refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid date format. Use YYYY-MM-DD",
      }),
    timeSlot: z
      .string({ required_error: "Time slot is required" })
      .regex(timeSlotRegex, "Time slot must be in format HH:MM-HH:MM (24h)"),
    notes: z.string().max(1000).optional(),
    triageResult: z
      .object({
        urgency: z.enum(["LOW", "MEDIUM", "HIGH"]),
        suggestedDepartment: z.string().optional(),
        summary: z.string().optional(),
        questionsForDoctor: z.array(z.string()).optional(),
      })
      .optional(),
  })
  .strict();

export const updateAppointmentSchema = z
  .object({
    date: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid date format. Use YYYY-MM-DD",
      })
      .optional(),
    timeSlot: z
      .string()
      .regex(timeSlotRegex, "Time slot must be in format HH:MM-HH:MM (24h)")
      .optional(),
    status: z
      .enum(["booked", "completed", "cancelled", "no-show"])
      .optional(),
    notes: z.string().max(1000).optional(),
  })
  .strict();

export const appointmentQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z.enum(["booked", "completed", "cancelled", "no-show"]).optional(),
    doctorId: objectId.optional(),
    patientId: objectId.optional(),
    date: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid date format",
      })
      .optional(),
  })
  .strict();
