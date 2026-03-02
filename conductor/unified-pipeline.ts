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

import { PipelineRouter } from "./router.js";
import { QuickBuilder, QuickBuildRequest } from "./quick-builder.js";
import { Orchestrator } from "./orchestrator.js";
import { FlowMapper } from "./flow-mapper.js";
// import { PlanWriter } from "./plan-writer.js"; // Commented out - plan approval flow removed
import { logger } from "./utils/logger.js";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { AgentSessionService } from "./auth/agent-session-service.js";
import fs from "fs";
import path from "path";

export interface UnifiedRequest {
    // Either prompt OR figmaFileKey must be provided
    prompt?: string;
    figmaFileKey?: string;
    figmaNodeId?: string;
    figmaFrameIds?: string[];   // Selected frame node IDs — empty / absent means build all frames
    figmaToken?: string;        // User's Figma OAuth token (for on-demand ingestion)

    // Options
    forcePipeline?: "quick" | "full"; // Override router decision
    userRequirements?: any; // For Figma pipeline
    sessionId?: string; // Project UUID — doubles as workspace folder name
    signal?: AbortSignal; // For cancellation - abort mid-generation
    logger?: any; // Optional logger for tracking generation progress
    costTracker?: any; // Cost tracker for usage-based billing

    // Callbacks for real-time updates
    onStart?: (data: { pipeline: "quick" | "full" | "chat"; prompt?: string }) => void;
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
    pipeline: "quick" | "full" | "chat";
    outputDir: string;
    duration: number;
    metadata: {
        routeDecision?: any;
        filesCreated?: string[];
        flows?: string[];
        error?: string;
        sandpackFiles?: SandpackFiles;
        chatResponse?: string; // Text reply for conversational messages
        journey?: any; // Structured agent execution timeline from JourneyTracker
    };
}

export class UnifiedPipeline {
    private router: PipelineRouter;
    private sessionService: AgentSessionService;

    constructor() {
        this.router = new PipelineRouter();
        this.sessionService = new AgentSessionService();
    }

    /**
     * Main entry point - handles any code generation request
     */
    async execute(request: UnifiedRequest): Promise<UnifiedResult> {
        const startTime = Date.now();

        logger.action("Universal Conductor: Unified Pipeline");

        try {
            // Check if already aborted before starting
            if (request.signal?.aborted) {
                throw new DOMException("Generation aborted by user", "AbortError");
            }

            // Validate request
            this.validateRequest(request);

            // Step 1: Route decision
            // Rule 0: If a workspace already exists for this session AND the user is NOT
            // providing a new Figma file, use QUICK (follow-up text edit).
            // If the user IS providing Figma data, always route normally so the FULL pipeline
            // can re-process the design — this handles retries after failed Figma attempts.
            const workspacesRoot = process.env.WORKSPACES_DIR
                ? path.resolve(process.env.WORKSPACES_DIR)
                : path.join(process.cwd(), "workspaces");
            const existingWorkspace = request.sessionId
                && fs.existsSync(path.join(workspacesRoot, request.sessionId));
            const hasFigmaInput = !!(request.figmaFileKey);

            // Always call router to allow chat mode in follow-ups
            const routeDecision = request.forcePipeline
                ? this.createForcedDecision(request.forcePipeline)
                : await this.router.route({
                      prompt: request.prompt || "",
                      figmaFileKey: request.figmaFileKey,
                      figmaNodeId: request.figmaNodeId
                  });

            // For existing workspaces without Figma: downgrade FULL→QUICK (can't do full pipeline without Figma)
            // But allow CHAT mode to pass through for conversational follow-ups
            if (existingWorkspace && !hasFigmaInput && routeDecision.pipeline === "full") {
                logger.info(" Existing workspace + no Figma → downgrading FULL to QUICK pipeline");
                routeDecision.pipeline = "quick";
                routeDecision.reason = "Follow-up edit on existing workspace (no Figma)";
            }

            logger.info(`\n Route Decision: ${routeDecision.pipeline.toUpperCase()} Pipeline`);
            logger.info(`   Reason: ${routeDecision.reason}`);
            logger.info(`   Confidence: ${(routeDecision.confidence * 100).toFixed(0)}%\n`);

            // Emit start event so frontend can create incomplete DB entry
            if (request.onStart) {
                request.onStart({
                    pipeline: routeDecision.pipeline,
                    prompt: request.prompt
                });
            }

            // Step 2: Execute appropriate pipeline
            let result: UnifiedResult;

            // Full pipeline requires a Figma file key — downgrade to quick if missing
            if (routeDecision.pipeline === "full" && !request.figmaFileKey) {
                logger.info("  FULL pipeline selected but no Figma file key provided → falling back to QUICK");
                routeDecision.pipeline = "quick";
            }

            if (routeDecision.pipeline === "chat") {
                result = await this.executeChatPipeline(request, routeDecision);
            } else if (routeDecision.pipeline === "quick") {
                result = await this.executeQuickPipeline(request, routeDecision);
            } else {
                result = await this.executeFullPipeline(request, routeDecision);
            }

            const duration = Date.now() - startTime;
            result.duration = duration;

            logger.success(`\n Pipeline Complete in ${(duration / 1000).toFixed(1)}s`);
            logger.info(` Output: ${result.outputDir}`);

            return result;

        } catch (error: any) {
            const duration = Date.now() - startTime;
            logger.error("Pipeline Failed", error);

            return {
                success: false,
                pipeline: "full",
                outputDir: "",
                duration,
                metadata: {
                    error: error.message
                }
            };
        }
    }

    /**
     * Execute Chat Pipeline — conversational response, no code generation
     * Now includes conversation history for context continuity
     */
    private async executeChatPipeline(
        request: UnifiedRequest,
        routeDecision: any
    ): Promise<UnifiedResult> {
        logger.action("Executing Chat Pipeline");

        const apiKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
        const model = new ChatGoogleGenerativeAI({
            model: "gemini-2.5-flash-lite",  // Ultra-cheap model for routing/greetings ($0.10/1M input vs $0.30/1M)
            temperature: 0.7,
            apiKey: apiKey!
        });

        const systemPrompt = `You are Conductor, an AI assistant specialising in frontend development. You have two modes:

1. **Build mode** — when someone asks you to create, build, or generate UI, you trigger code generation (that's handled separately, not in this response).
2. **Chat mode** — for everything else: answer questions, explain concepts, give advice, have a normal conversation.

You are a knowledgeable frontend engineer. You can:
- Answer questions about React, TypeScript, Tailwind CSS, Vite, CSS, accessibility, and web dev in general
- Explain concepts, debug ideas, suggest approaches, review architecture
- Have general conversations and greet users naturally

When someone asks you to actually BUILD something (generate code), acknowledge it briefly and let them know you're starting — but keep it short since the generation is already being triggered.

**IMPORTANT - Continuation Requests:**
If the user says something like "continue", "complete the request", "finish it", "keep going", or refers to a previous task, check the conversation history. If there's a previous generation request that wasn't completed or stopped:
- Acknowledge what they asked for previously
- Let them know they should try submitting a more specific generation request like "continue building the [feature name] from before" or re-describe what they want
- Explain that continuation works best with specific requests rather than generic "continue" commands

If someone asks you something completely outside tech/design (e.g. unrelated topics), politely note that you're focused on frontend development and UI building, then offer to help with something in that space.

Keep responses concise and natural. No bullet-point dumps unless asked. Be warm, direct, and helpful.`;

        try {
            // Load conversation history if sessionId provided
            const sessionId = request.sessionId || 'chat-default';
            let conversationHistory: any[] = [];

            if (request.sessionId) {
                const savedMessages = await this.sessionService.loadSession(sessionId);
                if (savedMessages && savedMessages.length > 0) {
                    // Keep at least the last 8 messages (4 user + 4 AI = 4 conversation pairs)
                    // This ensures enough context for continuation requests
                    // Matches the QUICK pipeline's history depth for consistency
                    const MIN_CONTEXT_MESSAGES = 8;
                    const startIdx = Math.max(0, savedMessages.length - MIN_CONTEXT_MESSAGES);
                    conversationHistory = savedMessages.slice(startIdx).map((msg: any) => ({
                        role: msg.type === 'human' ? 'user' : 'assistant',
                        content: msg.content
                    }));
                    logger.info(` Chat: Loaded ${conversationHistory.length} messages from session ${sessionId}`);
                }
            }

            // Build messages array: system prompt + history + current message
            const messages = [
                { role: "system" as const, content: systemPrompt },
                ...conversationHistory,
                { role: "user" as const, content: request.prompt || "Hello" }
            ];

            const response = await model.invoke(messages);

            const reply = typeof response.content === "string"
                ? response.content
                : (response.content as any[])[0]?.text ?? "I'm here to help you build frontend applications. What would you like to create?";

            // Save conversation to history for future continuity
            if (request.sessionId) {
                const updatedHistory = [
                    ...conversationHistory,
                    { role: "user", content: request.prompt || "Hello" },
                    { role: "assistant", content: reply }
                ];

                // Convert to BaseMessage format for storage
                const baseMessages = updatedHistory.map(msg =>
                    msg.role === 'user' ? new HumanMessage(msg.content) : new AIMessage(msg.content)
                );

                await this.sessionService.saveSession(
                    request.sessionId,
                    sessionId,
                    baseMessages
                );
                logger.info(` Chat: Saved conversation to session ${sessionId}`);
            }

            logger.success(` Chat response generated`);

            return {
                success: true,
                pipeline: "chat",
                outputDir: "",
                duration: 0,
                metadata: {
                    routeDecision,
                    chatResponse: reply
                }
            };
        } catch (error: any) {
            logger.error("Chat pipeline failed", error);
            return {
                success: true, // still "success" so we show a message not an error
                pipeline: "chat",
                outputDir: "",
                duration: 0,
                metadata: {
                    routeDecision,
                    chatResponse: "I'm Conductor, your AI frontend builder. Describe what you want to build and I'll generate the code for you!"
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
        logger.action("Executing Quick Generation Pipeline");

        // projectId = sessionId (Supabase project UUID) → stable workspace folder name
        // Fallback to timestamp only if no sessionId (e.g. direct API calls without a project)
        const projectId = request.sessionId ?? `quick-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)}`;
        const builder = new QuickBuilder(projectId);

        const buildRequest: QuickBuildRequest = {
            prompt: request.prompt!,
            sessionId: request.sessionId,
            signal: request.signal,
            onFileGenerated: request.onFileGenerated,
            logger: request.logger,
            costTracker: request.costTracker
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
                sandpackFiles: buildResult.sandpackFiles,
                journey: buildResult.journey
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
        logger.action(" Executing Full Pipeline (Architect → Planner → Orchestrator)");

        if (!request.figmaFileKey) {
            throw new Error("Full pipeline requires Figma file key");
        }

        const fileKey = request.figmaFileKey;

        try {
            // Phase 1: Flow Mapping
            logger.info("\n Phase 1: Flow Mapping (Architect)");

            // Load or create user requirements
            const userRequirements = request.userRequirements || this.getDefaultRequirements(request.prompt);

            const mapper = new FlowMapper(request.costTracker);
            const internalPlan = await mapper.analyze(
                fileKey,
                userRequirements,
                request.figmaFrameIds,
                request.figmaToken,
                request.sessionId  // Pass projectId for skeleton caching
            );

            // User-facing build plan phase removed — build starts immediately after internal plan
            // The internal plan (JSON) is sufficient for the orchestrator to execute
            // TODO: Re-enable plan presentation when we add plan approval UI flow

            // // Emit plan to frontend if callback provided
            // if (request.onPlanReady) {
            //     request.onPlanReady({
            //         flows: internalPlan.flows.map((f: any) => ({
            //             name: f.name,
            //             frames: f.frames,
            //             estimatedTime: f.frames.length * 90 // ~90s per frame
            //         })),
            //         totalFrames: internalPlan.buildOrder.length,
            //         estimatedMinutes: Math.ceil(internalPlan.buildOrder.length * 1.5)
            //     });
            // }

            // // Phase 1.5: Plan Writing (COMMENTED OUT — build starts immediately)
            // logger.info("\n Phase 1.5: Writing User Plan");
            // const writer = new PlanWriter();
            // await writer.generate(
            //     fileKey,
            //     internalPlan,
            //     request.prompt || "Web application based on design",
            //     userRequirements
            // );

            // Phase 2: Orchestration (Build Execution)
            logger.info("\n Phase 2: Build Orchestration");

            const orchestrator = new Orchestrator(fileKey, request.sessionId, request.figmaToken, request.onFileGenerated, request.signal, request.logger, request.costTracker);
            await orchestrator.execute();

            // Read all generated files back into Sandpack format — same as QuickBuilder does.
            // This enables: Sandpack preview, Supabase generations storage, version history, GitHub auto-sync.
            const sandpackFiles = orchestrator.getSandpackFiles();

            // Derive filesCreated from sandpackFiles — same shape as QuickBuilder.scanCreatedFiles().
            // Frontend gates ALL post-generation work (DB save, version history, status update, toast)
            // on filesCreated.length > 0, so this MUST be populated.
            const filesCreated = Object.keys(sandpackFiles)
                .filter(k => k.startsWith('/src/') && (k.endsWith('.tsx') || k.endsWith('.ts')))
                .map(k => k.slice(1)); // strip leading '/' → "src/pages/Login.tsx"

            // Get journey data for database storage
            const journey = orchestrator.getJourney();

            return {
                success: true,
                pipeline: "full",
                outputDir: orchestrator.getOutputDir(),
                duration: 0, // Will be set by caller
                metadata: {
                    routeDecision,
                    flows: internalPlan.flows.map((f: any) => f.name),
                    filesCreated,
                    sandpackFiles,
                    journey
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
            logger.warn("Both prompt and Figma file provided. Using Figma file.");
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
