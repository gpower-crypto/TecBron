/**
 * SSE Streaming Endpoint
 *
 * Provides Server-Sent Events (SSE) streaming for real-time progress updates.
 * Frontend can connect using the EventSource API for live updates during generation.
 *
 * Events emitted:
 * - progress: Status messages during generation
 * - plan: Build plan (for full pipeline)
 * - file: File generated notification
 * - complete: Generation finished
 * - error: Generation failed
 */

import { Router } from "express";
import { ConductorAPI, APIGenerateResponse, BuildPlan } from "./api.js";
import { logger } from "./utils/logger.js";

export interface SSEEvent {
    type: "progress" | "plan" | "file" | "complete" | "error";
    message?: string;
    data?: any;
}

/**
 * Create Express router with SSE streaming endpoint
 */
export function createStreamRouter(): Router {
    const router = Router();

    /**
     * GET /generate/stream
     *
     * Query params:
     * - prompt: Text prompt for generation
     * - sessionId: Session ID for conversation memory
     * - figmaFileKey: (optional) Figma file key for full pipeline
     * - forcePipeline: (optional) Force "quick" or "full" pipeline
     */
    router.get("/generate/stream", async (req, res) => {
        // Set SSE headers
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no"); // Disable nginx buffering

        // Parse query parameters
        const prompt = req.query.prompt as string;
        const sessionId = req.query.sessionId as string;
        const figmaFileKey = req.query.figmaFileKey as string;
        const forcePipeline = req.query.forcePipeline as "quick" | "full" | undefined;

        // Validate input
        if (!prompt && !figmaFileKey) {
            sendEvent(res, {
                type: "error",
                message: "Either 'prompt' or 'figmaFileKey' query parameter is required"
            });
            res.end();
            return;
        }

        logger.info(`📡 SSE Stream started: sessionId=${sessionId}, prompt="${prompt?.substring(0, 50)}..."`);

        const api = new ConductorAPI();

        try {
            await api.generate({
                prompt,
                figmaFileKey,
                forcePipeline,
                sessionId,

                onProgress: (message) => {
                    sendEvent(res, { type: "progress", message });
                },

                onPlanReady: (plan: BuildPlan) => {
                    sendEvent(res, { type: "plan", data: plan });
                },

                onFileGenerated: (file) => {
                    sendEvent(res, {
                        type: "file",
                        data: {
                            path: file.path,
                            content: file.content
                        }
                    });
                },

                onComplete: (result) => {
                    sendEvent(res, {
                        type: "complete",
                        data: {
                            success: result.success,
                            pipeline: result.pipeline,
                            outputDir: result.outputDir,
                            duration: result.duration,
                            filesCreated: result.metadata.filesCreated,
                            flows: result.metadata.flows
                        }
                    });
                    res.end();
                },

                onError: (error) => {
                    sendEvent(res, {
                        type: "error",
                        message: error.message
                    });
                    res.end();
                }
            });

        } catch (error: any) {
            sendEvent(res, {
                type: "error",
                message: error.message
            });
            res.end();
        }

        // Handle client disconnect
        req.on("close", () => {
            logger.info(`📡 SSE Stream closed: sessionId=${sessionId}`);
        });
    });

    /**
     * POST /generate/stream
     *
     * Same as GET but accepts body parameters for complex requests
     */
    router.post("/generate/stream", async (req, res) => {
        // Set SSE headers
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no");

        const { prompt, sessionId, figmaFileKey, forcePipeline, userRequirements } = req.body;

        if (!prompt && !figmaFileKey) {
            sendEvent(res, {
                type: "error",
                message: "Either 'prompt' or 'figmaFileKey' is required"
            });
            res.end();
            return;
        }

        logger.info(`📡 SSE Stream (POST) started: sessionId=${sessionId}`);

        const api = new ConductorAPI();

        try {
            await api.generate({
                prompt,
                figmaFileKey,
                forcePipeline,
                sessionId,
                userRequirements,

                onProgress: (message) => {
                    sendEvent(res, { type: "progress", message });
                },

                onPlanReady: (plan: BuildPlan) => {
                    sendEvent(res, { type: "plan", data: plan });
                },

                onFileGenerated: (file) => {
                    sendEvent(res, {
                        type: "file",
                        data: {
                            path: file.path,
                            content: file.content
                        }
                    });
                },

                onComplete: (result) => {
                    sendEvent(res, {
                        type: "complete",
                        data: {
                            success: result.success,
                            pipeline: result.pipeline,
                            outputDir: result.outputDir,
                            duration: result.duration,
                            filesCreated: result.metadata.filesCreated,
                            flows: result.metadata.flows
                        }
                    });
                    res.end();
                },

                onError: (error) => {
                    sendEvent(res, {
                        type: "error",
                        message: error.message
                    });
                    res.end();
                }
            });

        } catch (error: any) {
            sendEvent(res, {
                type: "error",
                message: error.message
            });
            res.end();
        }

        req.on("close", () => {
            logger.info(`📡 SSE Stream closed: sessionId=${sessionId}`);
        });
    });

    /**
     * GET /sessions/:sessionId/clear
     *
     * Clear conversation memory for a session
     */
    router.delete("/sessions/:sessionId", async (req, res) => {
        const { sessionId } = req.params;

        // Import EngineAgent to access session management
        const { EngineAgent } = await import("../engine/agent.js");
        const agent = new EngineAgent("");
        agent.clearSession(sessionId);
        await agent.close();

        res.json({ success: true, message: `Session ${sessionId} cleared` });
    });

    /**
     * GET /sessions
     *
     * List all active sessions
     */
    router.get("/sessions", async (req, res) => {
        const { EngineAgent } = await import("../engine/agent.js");
        const agent = new EngineAgent("");
        const sessions = agent.getActiveSessions();
        await agent.close();

        res.json({ sessions });
    });

    return router;
}

/**
 * Send an SSE event to the client
 */
function sendEvent(res: any, event: SSEEvent): void {
    const data = JSON.stringify(event);
    res.write(`data: ${data}\n\n`);

    // Flush the response if available (for some frameworks)
    if (res.flush) {
        res.flush();
    }
}

/**
 * Convenience export for direct usage
 */
export default createStreamRouter;
