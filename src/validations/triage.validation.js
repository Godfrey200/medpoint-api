import { z } from "zod";

/**
 * Triage input validation
 * Only symptoms, age, and gender are accepted.
 * Never accept name or phone.
 */
export const triageSchema = z
  .object({
    symptoms: z
      .string({ required_error: "Symptoms are required" })
      .min(10, "Please describe the symptoms in more detail (at least 10 characters)")
      .max(1000, "Symptoms description is too long")
      .trim(),
    age: z.coerce
      .number({ required_error: "Age is required" })
      .int("Age must be a whole number")
      .min(0, "Age cannot be negative")
      .max(120, "Age seems invalid"),
    gender: z.enum(["male", "female", "other"], {
      errorMap: () => ({ message: "Gender must be male, female or other" }),
    }),
  })
  .strict();
