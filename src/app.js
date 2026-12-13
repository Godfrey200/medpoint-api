import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import mongoSanitize from "express-mongo-sanitize";
import hpp from "hpp";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";

import env from "./config/env.js";
import swaggerSpec from "./config/swagger.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import { ApiResponse } from "./utils/ApiResponse.js";
import { asyncHandler } from "./utils/asyncHandler.js";
import authRoutes from "./routes/auth.routes.js";
import patientRoutes from "./routes/patient.routes.js";
import triageRoutes from "./routes/triage.routes.js";
import appointmentRoutes from "./routes/appointment.routes.js";
import drugRoutes from "./routes/drug.routes.js";
import prescriptionRoutes from "./routes/prescription.routes.js";
import queueRoutes from "./routes/queue.routes.js";

const app = express();

// ---------------------------------------------------------------------------
// Security & global middleware
// ---------------------------------------------------------------------------

// Secure HTTP headers
// Note: We slightly relax helmet for Swagger UI in development
app.use(
  helmet({
    contentSecurityPolicy: env.NODE_ENV === "production" ? undefined : false,
  })
);

// CORS – allowlist only the frontend origin (never "*")
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parsers
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));

// Prevent NoSQL injection
app.use(mongoSanitize());

// Prevent HTTP Parameter Pollution
app.use(hpp());

// Global rate limiting
const limiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests from this IP, please try again later.",
  },
});
app.use("/api", limiter);

// Stricter rate limit for authentication endpoints (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});

// Request logging (development only)
if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// ---------------------------------------------------------------------------
// Swagger Documentation
// Available at: http://localhost:5000/api-docs
// ---------------------------------------------------------------------------
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "MedPoint AI API Docs",
    customCss: ".swagger-ui .topbar { display: none }",
    swaggerOptions: {
      persistAuthorization: true, // To Keep JWT token after page refresh
    },
  })
);

// Raw OpenAPI JSON (useful for Postman / external tools)
app.get("/api-docs.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.send(swaggerSpec);
});

// ---------------------------------------------------------------------------
// Health check (no auth required)
// ---------------------------------------------------------------------------
/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [System]
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
app.get(
  "/health",
  asyncHandler(async (req, res) => {
    res.status(200).json(
      new ApiResponse(
        200,
        {
          status: "ok",
          environment: env.NODE_ENV,
          timestamp: new Date().toISOString(),
        },
        "MedPoint AI is running"
      )
    );
  })
);

// ---------------------------------------------------------------------------
// API Routes – Base path: /api/v1
// ---------------------------------------------------------------------------
app.use("/api/v1/auth", authLimiter, authRoutes);
app.use("/api/v1/patients", patientRoutes);
app.use("/api/v1/triage", triageRoutes);
app.use("/api/v1/appointments", appointmentRoutes);
app.use("/api/v1/drugs", drugRoutes);
app.use("/api/v1/prescriptions", prescriptionRoutes);
app.use("/api/v1/queues", queueRoutes);

// ---------------------------------------------------------------------------
// 404 handler
// ---------------------------------------------------------------------------
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// ---------------------------------------------------------------------------
// Central error handler (MUST be last)
// ---------------------------------------------------------------------------
app.use(errorMiddleware);

export default app;
