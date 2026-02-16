/**
 * Unified Pipeline
 *
 * Single entry point for all code generation requests.
 * Automatically routes to the appropriate pipeline based on request analysis.
 *
 * Flow:
 * 1. Receive request (text prompt or Figma file)
 * 2. Route to appropriate pipeline (Router)
 * 3. Execute pipeline (Quick Builder or Full Orchestrator)
 * 4. Return result
 */

import { PipelineRouter, RouteInput } from "./router.js";
import { QuickBuilder, QuickBuildRequest } from "./quick-builder.js";
import { Orchestrator } from "./orchestrator.js";
import { FlowMapper } from "./flow-mapper.js";
import { PlanWriter } from "./plan-writer.js";
import { logger } from "./utils/logger.js";
import * as fs from "fs";
import * as path from "path";

export interface UnifiedRequest {
    // Either prompt OR figmaFileKey must be provided
    prompt?: string;
    figmaFileKey?: string;
    figmaNodeId?: string;

    // Optional overrides
    forcePipeline?: "quick" | "full"; // Override router decision
    outputDir?: string; // Custom output directory
    userRequirements?: any; // For Figma pipeline
    sessionId?: string; // For conversation memory - enables iterative refinement

    // Callbacks for real-time updates
    onPlanReady?: (plan: any) => void;
    onFileGenerated?: (file: { path: string; content: string }) => void;
}

export interface SandpackFiles {
    [path: string]: {
        code: string;
        hidden?: boolean;
    };
}

export interface UnifiedResult {
    success: boolean;
    pipeline: "quick" | "full";
    outputDir: string;
    duration: number;
    metadata: {
        routeDecision?: any;
        filesCreated?: string[];
        flows?: string[];
        error?: string;
        sandpackFiles?: SandpackFiles; // Files formatted for Sandpack preview
    };
}

export class UnifiedPipeline {
    private router: PipelineRouter;

    constructor() {
        this.router = new PipelineRouter();
    }

    /**
     * Main entry point - handles any code generation request
     */
    async execute(request: UnifiedRequest): Promise<UnifiedResult> {
        const startTime = Date.now();

        logger.action("🚀 Universal Conductor: Unified Pipeline");

        try {
            // Validate request
            this.validateRequest(request);

            // Step 1: Route decision
            const routeDecision = request.forcePipeline
                ? this.createForcedDecision(request.forcePipeline)
                : await this.router.route({
                      prompt: request.prompt || "",
                      figmaFileKey: request.figmaFileKey,
                      figmaNodeId: request.figmaNodeId
                  });

            logger.info(`\n📍 Route Decision: ${routeDecision.pipeline.toUpperCase()} Pipeline`);
            logger.info(`   Reason: ${routeDecision.reason}`);
            logger.info(`   Confidence: ${(routeDecision.confidence * 100).toFixed(0)}%\n`);

            // Step 2: Execute appropriate pipeline
            let result: UnifiedResult;

            if (routeDecision.pipeline === "quick") {
                result = await this.executeQuickPipeline(request, routeDecision);
            } else {
                result = await this.executeFullPipeline(request, routeDecision);
            }

            const duration = Date.now() - startTime;
            result.duration = duration;

            logger.success(`\n🎉 Pipeline Complete in ${(duration / 1000).toFixed(1)}s`);
            logger.info(`📂 Output: ${result.outputDir}`);

            return result;

        } catch (error: any) {
            const duration = Date.now() - startTime;
            logger.error("❌ Pipeline Failed", error);

            return {
                success: false,
                pipeline: "full",
                outputDir: request.outputDir || "",
                duration,
                metadata: {
                    error: error.message
                }
            };
        }
    }

    /**
     * Execute Quick Generation Pipeline
     */
    private async executeQuickPipeline(
        request: UnifiedRequest,
        routeDecision: any
    ): Promise<UnifiedResult> {
        logger.action("⚡ Executing Quick Generation Pipeline");

        const builder = new QuickBuilder(request.outputDir);

        const buildRequest: QuickBuildRequest = {
            prompt: request.prompt!,
            outputDir: request.outputDir,
            sessionId: request.sessionId,
            onFileGenerated: request.onFileGenerated
        };

        const buildResult = await builder.build(buildRequest);

        return {
            success: buildResult.success,
            pipeline: "quick",
            outputDir: buildResult.outputDir,
            duration: buildResult.duration,
            metadata: {
                routeDecision,
                filesCreated: buildResult.filesCreated,
                error: buildResult.error,
                sandpackFiles: buildResult.sandpackFiles
            }
        };
    }

    /**
     * Execute Full Figma Pipeline (Architect → Planner → Orchestrator)
     */
    private async executeFullPipeline(
        request: UnifiedRequest,
        routeDecision: any
    ): Promise<UnifiedResult> {
        logger.action("🏗️ Executing Full Pipeline (Architect → Planner → Orchestrator)");

        if (!request.figmaFileKey) {
            throw new Error("Full pipeline requires Figma file key");
        }

        const fileKey = request.figmaFileKey;

        try {
            // Phase 1: Flow Mapping
            logger.info("\n📊 Phase 1: Flow Mapping (Architect)");

            // Load or create user requirements
            const userRequirements = request.userRequirements || this.getDefaultRequirements(request.prompt);

            const mapper = new FlowMapper();
            const internalPlan = await mapper.analyze(fileKey, userRequirements);

            // Emit plan to frontend if callback provided
            if (request.onPlanReady) {
                request.onPlanReady({
                    flows: internalPlan.flows.map((f: any) => ({
                        name: f.name,
                        frames: f.frames,
                        estimatedTime: f.frames.length * 90 // ~90s per frame
                    })),
                    totalFrames: internalPlan.buildOrder.length,
                    estimatedMinutes: Math.ceil(internalPlan.buildOrder.length * 1.5)
                });
            }

            // Phase 1.5: Plan Writing
            logger.info("\n📝 Phase 1.5: Writing User Plan");

            const writer = new PlanWriter();
            await writer.generate(
                fileKey,
                internalPlan,
                request.prompt || "Web application based on design",
                userRequirements
            );

            // Phase 2: Orchestration (Build Execution)
            logger.info("\n🔨 Phase 2: Build Orchestration");

            const orchestrator = new Orchestrator(fileKey, request.outputDir);
            await orchestrator.execute();

            return {
                success: true,
                pipeline: "full",
                outputDir: orchestrator['outputDir'], // Access private property for result
                duration: 0, // Will be set by caller
                metadata: {
                    routeDecision,
                    flows: internalPlan.flows.map((f: any) => f.name)
                }
            };

        } catch (error) {
            logger.error("Full pipeline execution failed", error);
            throw error;
        }
    }

    /**
     * Validate incoming request
     */
    private validateRequest(request: UnifiedRequest) {
        if (!request.prompt && !request.figmaFileKey) {
            throw new Error("Either 'prompt' or 'figmaFileKey' must be provided");
        }

        if (request.prompt && request.figmaFileKey) {
            // Both provided - prefer Figma
            logger.warn("⚠️ Both prompt and Figma file provided. Using Figma file.");
        }
    }

    /**
     * Create a forced route decision (when user overrides routing)
     */
    private createForcedDecision(pipeline: "quick" | "full") {
        return {
            pipeline,
            reason: "Forced by user",
            confidence: 1.0,
            metadata: {
                estimatedComplexity: pipeline === "quick" ? "simple" : "complex",
                requiresPlanning: pipeline === "full"
            }
        };
    }

    /**
     * Get default user requirements for Figma pipeline
     */
    private getDefaultRequirements(prompt?: string) {
        return {
            userPrompt: prompt || "Build a web application from this design",
            requirements: [
                "Modern, responsive design",
                "Follow design system patterns",
                "Maintain visual consistency",
                "Implement all interactive elements"
            ],
            stack: {
                frontend: "React + Vite + Tailwind CSS + shadcn/ui",
                routing: "React Router",
                typescript: true
            }
        };
    }
}

/**
 * Convenience function for quick execution
 */
export async function generate(request: UnifiedRequest): Promise<UnifiedResult> {
    const pipeline = new UnifiedPipeline();
    return await pipeline.execute(request);
}
