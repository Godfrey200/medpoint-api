import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { getTriageAssessment } from "../services/groq.service.js";
import logger from "../utils/logger.js";

/**
 * @desc    Perform AI-powered symptom triage
 * @route   POST /api/v1/triage
 * @access  Private (Nurse, Doctor, Admin)
 *
 * Security:
 * - Only symptoms, age, gender are sent to GROQ
 * - Patient name/phone are never accepted or forwarded
 */
export const performTriage = asyncHandler(async (req, res) => {
  const { symptoms, age, gender } = req.body;

  logger.info("Triage request received", {
    userId: req.user._id,
    age,
    gender,
    // Do NOT log full symptoms in production if highly sensitive
  });

  const triageResult = await getTriageAssessment(symptoms, age, gender);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        triage: triageResult,
        disclaimer:
          "This is an AI-assisted triage suggestion only. It is NOT a medical diagnosis. A qualified clinician must make the final decision.",
      },
      "Triage assessment completed"
    )
  );
});
