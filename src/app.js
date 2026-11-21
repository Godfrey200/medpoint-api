import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import mongoSanitize from "express-mongo-sanitize";
import hpp from "hpp";
import rateLimit from "express-rate-limit";

import env from "./config/env.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import { ApiResponse } from "./utils/ApiResponse.js";
import { asyncHandler } from "./utils/asyncHandler.js";

const app = express();

// ---------------------------------------------------------------------------
// Security & global middleware
// ---------------------------------------------------------------------------

// Secure HTTP headers
app.use(helmet());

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

// Rate limiting (global)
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

// Request logging (development only)
if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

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
 */
app.get(
  "/health",
  asyncHandler(async (req, res) => {
    res.status(200).json(
      new ApiResponse(200, {
        status: "ok",
        environment: env.NODE_ENV,
        timestamp: new Date().toISOString(),
      }, "MedPoint AI is running")
    );
  })
);

// ---------------------------------------------------------------------------
// API Routes (will be mounted here in later days)
// Base path: /api/v1
// ---------------------------------------------------------------------------
// import authRoutes from "./routes/auth.routes.js";
// app.use("/api/v1/auth", authRoutes);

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
