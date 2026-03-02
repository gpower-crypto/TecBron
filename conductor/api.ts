/**
 * API Interface for Universal Conductor
 *
 * Provides a clean programmatic interface for integrating with other systems.
 * Can be used from:
 * - Web servers (Express, Fastify, etc.)
 * - Serverless functions (Vercel, Netlify, AWS Lambda)
 * - Desktop apps (Electron)
 * - Other Node.js applications
 */

import { UnifiedPipeline, UnifiedRequest, UnifiedResult } from "./unified-pipeline.js";
import { logger } from "./utils/logger.js";

export interface APIGenerateRequest {
    // Input
    prompt?: string;
    figmaFileKey?: string;
    figmaNodeId?: string;
    figmaFrameIds?: string[];   // Selected frame node IDs (empty / absent = build all frames)
    figmaToken?: string;        // User's Figma OAuth token for on-demand ingestion

    // Options
    forcePipeline?: "quick" | "full";
    userRequirements?: any;
    sessionId?: string; // Project UUID — used as workspace folder name on the server
    signal?: AbortSignal; // For cancellation - abort mid-generation

    // Callbacks (optional)
    onStart?: (data: { pipeline: "quick" | "full" | "chat"; prompt?: string }) => void;
    onProgress?: (message: string) => void;
    onComplete?: (result: UnifiedResult) => void;
    onError?: (error: Error) => void;
    onPlanReady?: (plan: BuildPlan) => void; // Called when plan is ready (full pipeline)
    onFileGenerated?: (file: { path: string; content: string }) => void; // Called as files are created

    // Session-specific logger
    logger?: any; // Logger instance for this session

    // Cost tracking (for usage-based billing)
    costTracker?: any; // GenerationCostTracker instance
}

export interface BuildPlan {
    flows: Array<{
        name: string;
        frames: string[];
        estimatedTime: number;
    }>;
    totalFrames: number;
    estimatedMinutes: number;
}

export interface SandpackFiles {
    [path: string]: {
        code: string;
        hidden?: boolean;
    };
}

export interface APIGenerateResponse {
    success: boolean;
    pipeline: "quick" | "full" | "chat";
    outputDir: string;
    duration: number;
    filesCreated?: string[];
    flows?: string[];
    error?: string;
    sandpackFiles?: SandpackFiles; // Files formatted for Sandpack preview
}

/**
 * Main API class - single instance can handle multiple requests
 */
export class ConductorAPI {
    private pipeline: UnifiedPipeline;

    constructor() {
        this.pipeline = new UnifiedPipeline();
    }

    /**
     * Generate code from prompt or Figma file
     *
     * @example
     * ```ts
     * const api = new ConductorAPI();
     * const result = await api.generate({
     *   prompt: "build a login form",
     *   onProgress: (msg) => console.log(msg)
     * });
     * console.log(result.outputDir);
     * ```
     */
    async generate(request: APIGenerateRequest): Promise<APIGenerateResponse> {
        try {
            // Setup progress callback if provided
            if (request.onProgress) {
                this.setupProgressCallback(request.onProgress);
            }

            // Execute pipeline
            const unifiedRequest: UnifiedRequest = {
                prompt: request.prompt,
                figmaFileKey: request.figmaFileKey,
                figmaNodeId: request.figmaNodeId,
                figmaFrameIds: request.figmaFrameIds,
                figmaToken: request.figmaToken,
                forcePipeline: request.forcePipeline,
                userRequirements: request.userRequirements,
                sessionId: request.sessionId,
                signal: request.signal,
                logger: request.logger,
                costTracker: request.costTracker,
                onStart: request.onStart,
                onPlanReady: request.onPlanReady,
                onFileGenerated: request.onFileGenerated
            };

            const result = await this.pipeline.execute(unifiedRequest);

            // Check if pipeline succeeded - call appropriate callback
            if (!result.success && result.metadata.error) {
                // Pipeline failed - treat as error
                const error = new Error(result.metadata.error);
                if (request.onError) {
                    request.onError(error);
                }

                return {
                    success: false,
                    pipeline: result.pipeline,
                    outputDir: result.outputDir,
                    duration: result.duration,
                    error: result.metadata.error
                };
            }

            // Pipeline succeeded - call onComplete callback
            if (request.onComplete) {
                request.onComplete(result);
            }

            return {
                success: result.success,
                pipeline: result.pipeline,
                outputDir: result.outputDir,
                duration: result.duration,
                filesCreated: result.metadata.filesCreated,
                flows: result.metadata.flows,
                error: result.metadata.error,
                sandpackFiles: result.metadata.sandpackFiles
            };

        } catch (error: any) {
            // Call onError callback if provided
            if (request.onError) {
                request.onError(error);
            }

            return {
                success: false,
                pipeline: "full",
                outputDir: "",
                duration: 0,
                error: error.message
            };
        }
    }

    /**
     * Quick generation (forces quick pipeline)
     */
    async quick(prompt: string, options?: Partial<APIGenerateRequest>): Promise<APIGenerateResponse> {
        return this.generate({
            prompt,
            forcePipeline: "quick",
            ...options
        });
    }

    /**
     * Full generation from Figma (forces full pipeline)
     */
    async fromFigma(fileKey: string, options?: Partial<APIGenerateRequest>): Promise<APIGenerateResponse> {
        return this.generate({
            figmaFileKey: fileKey,
            forcePipeline: "full",
            ...options
        });
    }

    /**
     * Setup progress callback to intercept logger messages
     */
    private setupProgressCallback(callback: (message: string) => void) {
        // Hook into logger to send progress updates
        const originalInfo = logger.info.bind(logger);
        const originalAction = logger.action.bind(logger);
        const originalSuccess = logger.success.bind(logger);

        logger.info = (msg: string, ...args: any[]) => {
            callback(msg);
            originalInfo(msg, ...args);
        };

        logger.action = (msg: string, ...args: any[]) => {
            callback(msg);
            originalAction(msg, ...args);
        };

        logger.success = (msg: string, ...args: any[]) => {
            callback(msg);
            originalSuccess(msg, ...args);
        };
    }
}

/**
 * Convenience function for one-off generation
 *
 * @example
 * ```ts
 * import { generate } from './conductor/api.js';
 *
 * const result = await generate({
 *   prompt: "build a login form"
 * });
 * ```
 */
export async function generate(request: APIGenerateRequest): Promise<APIGenerateResponse> {
    const api = new ConductorAPI();
    return api.generate(request);
}

/**
 * Express.js middleware example
 *
 * @example
 * ```ts
 * import express from 'express';
 * import { createExpressEndpoint } from './conductor/api.js';
 *
 * const app = express();
 * app.use(express.json());
 * app.post('/api/generate', createExpressEndpoint());
 * ```
 */
export function createExpressEndpoint() {
    const api = new ConductorAPI();

    return async (req: any, res: any) => {
        try {
            const { prompt, figmaFileKey, forcePipeline, sessionId } = req.body;

            if (!prompt && !figmaFileKey) {
                return res.status(400).json({
                    error: "Either 'prompt' or 'figmaFileKey' must be provided"
                });
            }

            const result = await api.generate({
                prompt,
                figmaFileKey,
                forcePipeline,
                sessionId,
                onProgress: (msg) => {
                    // Could use Server-Sent Events (SSE) here for real-time updates
                    console.log(msg);
                }
            });

            res.json(result);

        } catch (error: any) {
            res.status(500).json({
                error: error.message
            });
        }
    };
}

/**
 * Serverless function wrapper (Vercel, Netlify, AWS Lambda)
 *
 * @example
 * ```ts
 * // api/generate.ts (Vercel)
 * import { createServerlessHandler } from '../conductor/api.js';
 * export default createServerlessHandler();
 * ```
 */
export function createServerlessHandler() {
    const api = new ConductorAPI();

    return async (req: any, res: any) => {
        if (req.method !== 'POST') {
            return res.status(405).json({ error: 'Method not allowed' });
        }

        try {
            const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
            const { prompt, figmaFileKey, forcePipeline, sessionId } = body;

            const result = await api.generate({
                prompt,
                figmaFileKey,
                forcePipeline,
                sessionId
            });

            return res.status(200).json(result);

        } catch (error: any) {
            return res.status(500).json({ error: error.message });
        }
    };
}
