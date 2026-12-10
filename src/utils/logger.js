import winston from "winston";
import env from "../config/env.js";

/**
 * Production-ready logger using Winston.
 * - In development: colorful console output
 * - In production: JSON format (easy to ship to log services)
 * - Never log passwords, tokens, or full patient medical data
 */

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const devFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  const metaString = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
  return `${timestamp} [${level}]: ${stack || message}${metaString}`;
});

const logger = winston.createLogger({
  level: env.NODE_ENV === "production" ? "info" : "debug",
  format: combine(
    errors({ stack: true }),
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" })
  ),
  defaultMeta: { service: "medpoint-ai" },
  transports: [
    new winston.transports.Console({
      format:
        env.NODE_ENV === "production"
          ? combine(timestamp(), json())
          : combine(colorize(), timestamp({ format: "HH:mm:ss" }), devFormat),
    }),
  ],
});

// In production you can later add file transports or external services (e.g. Logtail, Datadog)
// Example:
// new winston.transports.File({ filename: "logs/error.log", level: "error" })

export default logger;
