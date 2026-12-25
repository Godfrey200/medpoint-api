import nodemailer from "nodemailer";
import env from "../config/env.js";

/**
 * Create reusable transporter.
 * Development: Gmail + App Password
 * Production: can be swapped to Resend / SendGrid later.
 */
const transporter = nodemailer.createTransport({
  host: env.EMAIL_HOST,
  port: env.EMAIL_PORT,
  secure: env.EMAIL_PORT === 465,
  auth: {
    user: env.EMAIL_USER,
    pass: env.EMAIL_PASS,
  },
});

/**
 * Send password reset email (fire-and-forget style – never blocks the API response).
 * @param {string} to - User email
 * @param {string} resetToken - Plain reset token
 * @param {string} name - User name
 */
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

  // Fire-and-forget: we don't await in the controller so the API responds immediately.
  // Errors are logged but do not crash the request.
  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email] Password reset sent to ${to}`);
  } catch (error) {
    console.error(`[Email] Failed to send password reset to ${to}:`, error.message);
    // Do not throw – email failure should not break the API response
  }
};

/**
 * Send appointment confirmation email (fire-and-forget).
 * Currently patients only have phone numbers – this is ready for when email is added.
 * @param {Object} options
 * @param {string} options.patientName
 * @param {string} options.doctorName
 * @param {string} options.date - YYYY-MM-DD
 * @param {string} options.timeSlot
 * @param {string|null} options.to - recipient email (optional)
 */
export const sendAppointmentConfirmation = async ({
  patientName,
  doctorName,
  date,
  timeSlot,
  to,
}) => {
  if (!to) {
    // No email on patient record yet – skip silently
    return;
  }

  const mailOptions = {
    from: env.EMAIL_FROM || env.EMAIL_USER,
    to,
    subject: "MedPoint AI – Appointment Confirmation",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d6efd;">MedPoint AI</h2>
        <p>Hello ${patientName},</p>
        <p>Your appointment has been confirmed.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Doctor</strong></td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${doctorName}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Date</strong></td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${date}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Time</strong></td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${timeSlot}</td>
          </tr>
        </table>
        <p>Please arrive 10–15 minutes early. Bring any previous medical records if available.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
        <p style="color: #999; font-size: 12px;">
          MedPoint AI – Clinic Management System
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    // Log only – never fail the API because of email
    console.error(`[Email] Appointment confirmation failed:`, error.message);
  }
};

/**
 * Send low-stock alert email to admin / pharmacist.
 * Fire-and-forget – never blocks the API.
 * @param {Object} drug - Drug document
 */
export const sendLowStockAlert = async (drug) => {
  const recipients = process.env.LOW_STOCK_EMAIL || env.EMAIL_USER;

  if (!recipients) return;

  const mailOptions = {
    from: env.EMAIL_FROM || env.EMAIL_USER,
    to: recipients,
    subject: `⚠️ MedPoint AI – Low Stock Alert: ${drug.name}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc3545;">Low Stock Alert</h2>
        <p>The following drug has reached or fallen below its low-stock threshold.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Drug</strong></td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${drug.name}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Category</strong></td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${drug.category}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Current Quantity</strong></td>
            <td style="padding: 8px; border-bottom: 1px solid #eee; color: #dc3545;"><strong>${drug.quantity}</strong></td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Threshold</strong></td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${drug.lowStockThreshold}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Unit</strong></td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${drug.unit || "units"}</td>
          </tr>
        </table>
        <p>Please restock as soon as possible.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
        <p style="color: #999; font-size: 12px;">MedPoint AI – Clinic Management System</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error(`[Email] Low stock alert failed for ${drug.name}:`, error.message);
  }
};

/**
 * Notify patient that they have been called from the queue.
 * Skips silently if no email is available.
 */
export const sendQueueCalledNotification = async ({
  to,
  patientName,
  ticketNumber,
  doctorName,
}) => {
  if (!to) return;

  const mailOptions = {
    from: env.EMAIL_FROM || env.EMAIL_USER,
    to,
    subject: `MedPoint AI – You have been called (Ticket #${ticketNumber})`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d6efd;">MedPoint AI</h2>
        <p>Hello ${patientName},</p>
        <p>Your ticket number <strong>#${ticketNumber}</strong> has been called.</p>
        ${
          doctorName
            ? `<p>Please proceed to see <strong>${doctorName}</strong>.</p>`
            : "<p>Please proceed to the consultation area.</p>"
        }
        <p>Thank you for your patience.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
        <p style="color: #999; font-size: 12px;">MedPoint AI – Clinic Management System</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error(`[Email] Queue called notification failed:`, error.message);
  }
};

/**
 * Notify patient that their prescription has been dispensed.
 * Skips silently if no email is available.
 */
export const sendPrescriptionDispensedNotification = async ({
  to,
  patientName,
  drugNames,
}) => {
  if (!to) return;

  const drugsList =
    Array.isArray(drugNames) && drugNames.length
      ? `<ul>${drugNames.map((n) => `<li>${n}</li>`).join("")}</ul>`
      : "<p>Your prescribed medication is ready.</p>";

  const mailOptions = {
    from: env.EMAIL_FROM || env.EMAIL_USER,
    to,
    subject: "MedPoint AI – Prescription Ready for Collection",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0d6efd;">MedPoint AI</h2>
        <p>Hello ${patientName},</p>
        <p>Your prescription has been dispensed and is ready for collection.</p>
        ${drugsList}
        <p>Please collect it from the pharmacy counter. Bring a valid ID if required.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
        <p style="color: #999; font-size: 12px;">MedPoint AI – Clinic Management System</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error(
      `[Email] Prescription dispensed notification failed:`,
      error.message
    );
  }
};
