import { z } from "zod";

const objectId = z
  .string({ required_error: "ID is required" })
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const addToQueueSchema = z
  .object({
    patientId: objectId,
    appointmentId: objectId.optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional().default("MEDIUM"),
    notes: z.string().max(500).trim().optional(),
  })
  .strict();

export const updateQueueStatusSchema = z
  .object({
    status: z.enum(
      ["waiting", "called", "in-progress", "completed", "skipped", "cancelled"],
      {
        errorMap: () => ({
          message:
            "Status must be waiting, called, in-progress, completed, skipped or cancelled",
        }),
      }
    ),
    doctorId: objectId.optional(),
    notes: z.string().max(500).trim().optional(),
  })
  .strict();

export const queueQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    status: z
      .enum([
        "waiting",
        "called",
        "in-progress",
        "completed",
        "skipped",
        "cancelled",
      ])
      .optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
    doctorId: objectId.optional(),
    patientId: objectId.optional(),
  })
  .strict();
