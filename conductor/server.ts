/**
 * Universal Conductor API Server
 *
 * Express server that exposes the Conductor API for frontend integration.
 *
 * Endpoints:
 * - POST /api/generate - Standard generation (returns when complete)
 * - GET /api/generate/stream - SSE streaming generation
 * - POST /api/generate/stream - SSE streaming with body params
 * - GET /api/sessions - List active sessions
 * - DELETE /api/sessions/:sessionId - Clear a session
 *
 * Usage:
 *   npx tsx conductor/server.ts
 *   # or
 *   npm run server
 */

import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { createExpressEndpoint } from "./api.js";
import { createStreamRouter } from "./stream-endpoint.js";
import authRoutes from "./auth/routes.js";
import figmaRoutes from "./auth/figma-routes.js";
import figmaApiRoutes from "./auth/figma-api.js";
import projectsRoutes from "./auth/projects-routes.js";
import githubRoutes from "./auth/github-routes.js";
import cronRoutes from "./auth/cron-routes.js";
import paymentRoutes from "./payment/routes.js";
import { logger } from "./utils/logger.js";
import { generalLimiter, authLimiter, generateLimiter } from "./middleware/rate-limit.js";

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

const app = express();

// Trust Railway's reverse proxy (required for express-rate-limit to work correctly)
app.set('trust proxy', 1);



const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean | string) => void) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      return callback(null, true);
    }

    const allowedOrigin = process.env.CORS_ORIGIN || "http://localhost:5173";

    // Allow exactly matching origin, localhost, or any vercel.app preview URL
    if (origin === allowedOrigin || origin.startsWith("http://localhost") || origin.endsWith(".vercel.app")) {
      callback(null, origin);
    } else {
      callback(null, allowedOrigin); // Fallback to explicitly allowed origin rather than erroring
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));

// Raw body for Stripe webhooks (must be before express.json())
app.use('/api/payment/webhook', express.raw({ type: 'application/json' }));

// Increase JSON body limit for sandpack_files (can be large)
app.use(express.json({ limit: '50mb' }));
app.use(cookieParser());

// Apply general rate limiter to all API routes
// 100 requests per 15 minutes per IP
app.use('/api', (req, res, next) => {
  if (req.method === "OPTIONS") return next();
  return generalLimiter(req, res, next);
});

// Health check (no rate limit)
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API Info
app.get("/api", (req, res) => {
  res.json({
    name: "Universal Conductor API",
    version: "1.0.0",
    endpoints: {
      "POST /api/auth/signup": "Create new user account",
      "POST /api/auth/login": "Sign in with email and password",
      "POST /api/auth/logout": "Sign out current user",
      "GET /api/auth/me": "Get current user profile",
      "POST /api/auth/reset-password": "Request password reset email",
      "POST /api/auth/update-password": "Update user password",
      "PUT /api/auth/profile": "Update user profile",
      "DELETE /api/auth/account": "Delete user account and all data (requires auth)",
      "GET /api/auth/figma/login": "Initiate Figma OAuth connection (requires auth)",
      "GET /api/auth/figma/callback": "Figma OAuth callback handler",
      "GET /api/auth/figma/status": "Check Figma connection status (requires auth)",
      "DELETE /api/auth/figma/disconnect": "Disconnect Figma account (requires auth)",
      "GET /api/figma/frames/:fileKey": "Fetch frames from Figma file (requires auth + Figma connection)",
      "GET /api/figma/file/:fileKey": "Fetch complete Figma file data (requires auth + Figma connection)",
      "GET /api/figma/images/:fileKey": "Fetch image URLs for Figma nodes (requires auth + Figma connection)",
      "GET /api/cron/cleanup-figma-cache": "Cleanup expired Figma cache (cron job)",
      "GET /api/cron/health": "Cron service health check",
      "POST /api/generate": "Standard generation (returns when complete)",
      "GET /api/generate/stream": "SSE streaming generation with query params",
      "POST /api/generate/stream": "SSE streaming generation with body params",
      "GET /api/sessions": "List active conversation sessions",
      "DELETE /api/sessions/:sessionId": "Clear a conversation session"
    },
    documentation: {
      generateParams: {
        prompt: "Text prompt describing what to build",
        figmaFileKey: "Figma file key for design-to-code",
        sessionId: "Session ID for conversation memory (optional)",
        forcePipeline: "Force 'quick' or 'full' pipeline (optional)"
      },
      sseEvents: {
        progress: "Status message during generation",
        plan: "Build plan (full pipeline only)",
        file: "File created notification",
        complete: "Generation finished",
        error: "Generation failed"
      }
    }
  });
});

// Authentication routes (with stricter rate limiting)
// 10 requests per 15 minutes per IP for auth endpoints
app.use("/api/auth", authLimiter, authRoutes);

// Figma OAuth routes
app.use("/api/auth", figmaRoutes);

// Figma API routes (file fetching)
app.use("/api/figma", figmaApiRoutes);

// Project management routes
app.use("/api/projects", projectsRoutes);

// GitHub OAuth routes + project push
app.use("/api/auth", githubRoutes);
app.use("/api/projects", githubRoutes);

// Cron job routes (cleanup tasks)
app.use("/api/cron", cronRoutes);

// Payment routes (Stripe)
app.use("/api/payment", paymentRoutes);

// Standard generation endpoint (with generation rate limiting)
// 100 generations per hour per user
app.post("/api/generate", generateLimiter, createExpressEndpoint());

// SSE streaming endpoints and session management (with generation rate limiting)
app.use("/api/generate", generateLimiter);
app.use("/api", createStreamRouter());

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  res.header("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "https://universal-conductor.vercel.app");
  res.header("Access-Control-Allow-Credentials", "true");

  logger.error("Server error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error"
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  logger.success(`Universal Conductor API running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`Health: /health`);
});

export { app };
