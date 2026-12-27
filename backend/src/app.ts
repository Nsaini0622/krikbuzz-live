
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "./config/env";

import readinessRoutes from "./routes/readiness.routes";
import healthRoutes from "./routes/health.routes";
import matchRoutes from "./routes/match.routes";
import authRoutes from "./routes/auth.routes";
import pushRoutes from "./notifications/push.routes";

import {
  notFound,
  errorHandler,
} from "./middleware/error.middleware";

// Initialize Express
const app = express();

// Trust reverse proxy
if (process.env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

// Security middleware
app.disable("x-powered-by");

app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

// JSON body parser
app.use(
  express.json({
    limit: "16kb",
  })
);

// Request logging
if (env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Root endpoint
app.get("/", (_req, res) => {
  res.json({
    name: "Krikbuzz Live API",
    version: "1.0.0",
    status: "running",
  });
});

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/ready", readinessRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);

// Phase 10 - Push notifications
app.use("/api/push", pushRoutes);

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

export default app;
