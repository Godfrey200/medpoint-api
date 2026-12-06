import { z } from "zod";

export const registerSchema = z
  .object({
    name: z
      .string({ required_error: "Name is required" })
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name cannot exceed 100 characters")
      .trim(),
    email: z
      .string({ required_error: "Email is required" })
      .email("Please provide a valid email")
      .toLowerCase()
      .trim(),
    password: z
      .string({ required_error: "Password is required" })
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password cannot exceed 128 characters"),
    role: z.enum(["admin", "doctor", "nurse", "pharmacist"], {
      errorMap: () => ({
        message: "Role must be admin, doctor, nurse or pharmacist",
      }),
    }),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z
      .string({ required_error: "Email is required" })
      .email("Please provide a valid email")
      .toLowerCase()
      .trim(),
    password: z
      .string({ required_error: "Password is required" })
      .min(1, "Password is required"),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z
      .string({ required_error: "Email is required" })
      .email("Please provide a valid email")
      .toLowerCase()
      .trim(),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string({ required_error: "Reset token is required" }).min(1),
    password: z
      .string({ required_error: "New password is required" })
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password cannot exceed 128 characters"),
  })
  .strict();