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

import express from "express";
import cors from "cors";
import { createExpressEndpoint } from "./api.js";
import { createStreamRouter } from "./stream-endpoint.js";
import { logger } from "./utils/logger.js";

const PORT = process.env.PORT || 3001;

const app = express();

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true
}));
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API Info
app.get("/api", (req, res) => {
    res.json({
        name: "Universal Conductor API",
        version: "1.0.0",
        endpoints: {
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

// Standard generation endpoint
app.post("/api/generate", createExpressEndpoint());

// SSE streaming endpoints and session management
app.use("/api", createStreamRouter());

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    logger.error("Server error:", err);
    res.status(500).json({
        error: err.message || "Internal server error"
    });
});

// Start server
app.listen(PORT, () => {
    logger.success(`🚀 Universal Conductor API running on port ${PORT}`);
    logger.info(`   Health: http://localhost:${PORT}/health`);
    logger.info(`   API Info: http://localhost:${PORT}/api`);
    logger.info(`   Generate: POST http://localhost:${PORT}/api/generate`);
    logger.info(`   Stream: GET http://localhost:${PORT}/api/generate/stream?prompt=...`);
});

export { app };
