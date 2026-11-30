import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import roleRoutes from "./routes/role.routes.js";
import permissionRoutes from "./routes/permission.routes.js";

const app = express();

app.disable("x-powered-by");

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// HTTP Logger
app.use(
  pinoHttp({
    logger,
    autoLogging: true,
  })
);

// Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// CORS
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-CSRF-Token",
    ],
  })
);

// Compression
app.use(compression());

// JSON
app.use(
  express.json({
    limit: "20kb",
  })
);

// URL Encoded
app.use(
  express.urlencoded({
    extended: true,
    limit: "20kb",
  })
);

// Cookies
app.use(cookieParser(env.COOKIE_SECRET));

// General API Rate Limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

// Health Check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MartStore API is running.",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Authentication
app.use("/api/auth", authRoutes);

// Users & Employees
app.use("/api/users", userRoutes);

// Roles
app.use("/api/roles", roleRoutes);

// Permissions
app.use("/api/permissions", permissionRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "The requested resource was not found.",
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;

  if (statusCode >= 500) {
    req.log?.error(
      {
        err,
        method: req.method,
        url: req.originalUrl,
      },
      "Internal server error"
    );
  }

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error."
        : err.message || "Request failed.",
    ...(env.NODE_ENV !== "production" && err.details
      ? { details: err.details }
      : {}),
  });
});

export default app;