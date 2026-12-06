import nodemailer from "nodemailer";
import env from "../config/env.js";

const transporter = nodemailer.createTransport({
  host: env.EMAIL_HOST,
  port: env.EMAIL_PORT,
  secure: env.EMAIL_PORT === 465,
  auth: {
    user: env.EMAIL_USER,
    pass: env.EMAIL_PASS,
  },
});

export const sendPasswordReset = async (to, resetToken, name) => {
  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;

  const mailOptions = {
    from: env.EMAIL_FROM || env.EMAIL_USER,
    to,
    subject: "MedPoint AI – Password Reset Request",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d6efd;">MedPoint AI</h2>
        <p>Hello ${name},</p>
        <p>You requested a password reset for your MedPoint AI account.</p>
        <p>Click the button below to set a new password. This link expires in <strong>10 minutes</strong>.</p>
        <p style="margin: 30px 0;">
          <a href="${resetUrl}" 
             style="background-color: #0d6efd; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 5px; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p>Or copy and paste this link into your browser:</p>
        <p style="word-break: break-all; color: #666;">${resetUrl}</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
        <p style="color: #999; font-size: 12px;">
          If you did not request this, please ignore this email. Your password will remain unchanged.
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email] Password reset sent to ${to}`);
  } catch (error) {
    console.error(`[Email] Failed to send password reset to ${to}:`, error.message);
  }
};

export const sendAppointmentConfirmation = async () => {};
export const sendLowStockAlert = async () => {};