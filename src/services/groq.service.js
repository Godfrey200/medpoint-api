import Groq from "groq-sdk";
import { z } from "zod";
import env from "../config/env.js";
import logger from "../utils/logger.js";

/**
 * GROQ AI Service – Symptom Triage
 *
 * Rules (from AGENTS.md):
 * - Model: llama-3.3-70b-versatile
 * - NEVER send patient name or phone
 * - Only send: symptoms, age, gender
 * - Must validate output with Zod
 * - On any failure → fallback to urgency MEDIUM (API must not crash)
 */

const groq = new Groq({
  apiKey: env.GROQ_API_KEY,
});

// Zod schema for the expected AI response
const triageResultSchema = z.object({
  urgency: z.enum(["LOW", "MEDIUM", "HIGH"]),
  suggestedDepartment: z.string().min(1),
  summary: z.string().min(1),
  questionsForDoctor: z.array(z.string()).default([]),
});

/**
 * Get triage assessment from GROQ
 * @param {string} symptoms
 * @param {number} age
 * @param {string} gender - male | female | other
 * @returns {Promise<{urgency, suggestedDepartment, summary, questionsForDoctor}>}
 */
export const getTriageAssessment = async (symptoms, age, gender) => {
  const fallback = {
    urgency: "MEDIUM",
    suggestedDepartment: "General Medicine",
    summary: "Triage service temporarily unavailable. Please proceed with standard assessment.",
    questionsForDoctor: [
      "How long have the symptoms been present?",
      "Are there any associated symptoms?",
    ],
  };

  try {
    const prompt = `You are a triage assistant, NOT a doctor. Do NOT give diagnosis. 
Return JSON only in this exact format:
{
  "urgency": "LOW" | "MEDIUM" | "HIGH",
  "suggestedDepartment": "string",
  "summary": "string",
  "questionsForDoctor": ["string"]
}

Patient information (anonymized):
- Age: ${age}
- Gender: ${gender}
- Symptoms: ${symptoms}

Guidelines:
- LOW: Mild symptoms, can wait
- MEDIUM: Needs attention today
- HIGH: Needs urgent care
Be concise and professional.`;

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content:
            "You are a medical triage assistant. You only return valid JSON. You never give a diagnosis. You never invent patient details.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.2,
      max_tokens: 500,
      response_format: { type: "json_object" },
    });

    const rawContent = completion.choices[0]?.message?.content;

    if (!rawContent) {
      logger.error("GROQ returned empty content");
      return fallback;
    }

    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch (parseError) {
      logger.error("Failed to parse GROQ JSON", { rawContent });
      return fallback;
    }

    // Validate with Zod
    const validation = triageResultSchema.safeParse(parsed);

    if (!validation.success) {
      logger.error("GROQ response failed Zod validation", {
        errors: validation.error.errors,
        received: parsed,
      });
      return fallback;
    }

    logger.info("GROQ triage completed", {
      urgency: validation.data.urgency,
      department: validation.data.suggestedDepartment,
    });

    return validation.data;
  } catch (error) {
    // Network error, rate limit, invalid key, etc.
    logger.error("GROQ service error", {
      message: error.message,
      status: error.status,
    });
    return fallback;
  }
};
