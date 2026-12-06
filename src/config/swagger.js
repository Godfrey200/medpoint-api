import swaggerJsdoc from "swagger-jsdoc";
import env from "./env.js";

/**
 * Swagger / OpenAPI configuration for MedPoint AI
 * Docs available at: /api-docs
 */
const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "MedPoint AI - Clinic Management API",
      version: "1.0.0",
      description:
        "Secure REST API for small clinics in Kampala, Uganda. Manages patients, appointments, triage (GROQ AI), drug inventory, prescriptions and queue.",
      contact: {
        name: "MedPoint AI Team",
      },
    },
    servers: [
      {
        url: `http://localhost:${env.PORT || 5000}`,
        description: "Development server",
      },
      {
        url: "https://your-app-name.onrender.com",
        description: "Production (Render)",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter the access token received from /api/v1/auth/login",
        },
      },
      schemas: {
        ApiResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string" },
            data: { type: "object" },
            statusCode: { type: "integer" },
          },
        },
        ApiError: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string" },
            errors: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: { type: "string" },
                  message: { type: "string" },
                },
              },
            },
          },
        },
        User: {
          type: "object",
          properties: {
            _id: { type: "string", example: "6b059b30a1b78543ce5e23e2" },
            name: { type: "string", example: "Dr. Jane Achieng" },
            email: { type: "string", example: "jane@clinic.ug" },
            role: {
              type: "string",
              enum: ["admin", "doctor", "nurse", "pharmacist"],
            },
            isActive: { type: "boolean", example: true },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        RegisterInput: {
          type: "object",
          required: ["name", "email", "password", "role"],
          properties: {
            name: { type: "string", example: "Admin User" },
            email: { type: "string", example: "admin@medpoint.ug" },
            password: { type: "string", example: "SecurePass123", minLength: 8 },
            role: {
              type: "string",
              enum: ["admin", "doctor", "nurse", "pharmacist"],
            },
          },
        },
        LoginInput: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", example: "admin@medpoint.ug" },
            password: { type: "string", example: "SecurePass123" },
          },
        },
        AuthTokens: {
          type: "object",
          properties: {
            user: { $ref: "#/components/schemas/User" },
            accessToken: { type: "string" },
            refreshToken: { type: "string" },
          },
        },
      },
    },
    tags: [
      { name: "System", description: "Health & system endpoints" },
      { name: "Auth", description: "Authentication & authorization" },
    ],
  },
  // Paths to files containing OpenAPI definitions (JSDoc comments)
  apis: ["./src/routes/*.js", "./src/controllers/*.js", "./src/app.js"],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
