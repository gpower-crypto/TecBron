/**
 * Pipeline Router
 *
 * Analyzes incoming requests and routes to the appropriate pipeline:
 * - Quick Generation: Simple text prompts → Direct component/page generation
 * - Full Pipeline: Figma files or complex requests → Architect/Planner/Orchestrator flow
 */

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { logger } from "./utils/logger.js";
import { modelManager } from "./model-manager.js";

export interface RouteInput {
    prompt: string;
    figmaFileKey?: string;
    figmaNodeId?: string;
}

export interface RouteDecision {
    pipeline: "quick" | "full" | "chat";
    reason: string;
    confidence: number; // 0-1
    metadata: {
        estimatedComplexity: "simple" | "medium" | "complex";
        requiresPlanning: boolean;
        suggestedApproach?: string;
    };
}

export class PipelineRouter {
    private model: ChatGoogleGenerativeAI;

    constructor() {
        // Use ModelManager so routing falls back if primary model is rate limited
        this.model = modelManager.createInstance(0);
    }

    /**
     * Analyze the request and decide which pipeline to use
     */
    async route(input: RouteInput): Promise<RouteDecision> {
        logger.action("Pipeline Router: Analyzing Request");

        // Rule 1: If Figma file key is provided, ALWAYS use full pipeline
        if (input.figmaFileKey) {
            logger.info("✓ Figma file detected → Full Pipeline");
            return {
                pipeline: "full",
                reason: "Figma file requires full architect/planner/orchestrator flow",
                confidence: 1.0,
                metadata: {
                    estimatedComplexity: "complex",
                    requiresPlanning: true
                }
            };
        }

        // Rule 2: Analyze text prompt for complexity
        const analysis = await this.analyzePrompt(input.prompt);

        logger.info(`Complexity: ${analysis.metadata.estimatedComplexity} | Confidence: ${(analysis.confidence * 100).toFixed(0)}%`);
        logger.info(`→ Using ${analysis.pipeline.toUpperCase()} pipeline`);

        return analysis;
    }

    /**
     * Use AI to analyze prompt complexity and decide routing
     */
    private async analyzePrompt(prompt: string): Promise<RouteDecision> {
        const systemPrompt = `You are a technical architect analyzing messages sent to an AI code generation assistant.

Your task: Classify the message into one of three routes.

**CHAT** — Conversational, non-generation messages:
- Greetings: "hi", "hello", "how are you"
- Questions about capabilities: "what can you do?", "how does this work?"
- Questions about code/tech without asking to build something
- Feedback, comments, general conversation
- Anything NOT asking the assistant to create/build/generate code
- NOTE: "continue", "finish", "complete the request" should go to QUICK, not CHAT

**QUICK Generation** (Single-shot, <30s):
- Single component: "build a login form", "create a button component"
- Simple pages: "landing page with hero", "404 page"
- Straightforward requirements with no architecture decisions
- Examples: "Build me a login form", "Create a product card", "Make a simple landing page"

**FULL Pipeline** (Planning required):
- Multi-page applications with routing
- Complex state management or data flow
- Multiple interconnected features
- Examples: "Build an e-commerce site with cart", "Create a blog with auth"

Return JSON only:
{
  "pipeline": "chat" | "quick" | "full",
  "reason": "Brief explanation",
  "confidence": 0.0-1.0,
  "metadata": {
    "estimatedComplexity": "simple" | "medium" | "complex",
    "requiresPlanning": true | false,
    "suggestedApproach": "One-line recommendation"
  }
}`;

        try {
            const response = await this.model.invoke([
                { role: "system", content: systemPrompt },
                { role: "user", content: `REQUEST: ${prompt}` }
            ]);

            // Extract JSON from response
            const content: string = typeof response.content === 'string'
                ? response.content
                : (response.content[0]?.text as string) || '';

            // Try to extract JSON from markdown code blocks
            const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/)
                || content.match(/```\s*([\s\S]*?)\s*```/)
                || content.match(/\{[\s\S]*\}/);

            if (!jsonMatch) {
                logger.warn("Could not parse router decision, defaulting to quick pipeline");
                return this.getDefaultDecision(prompt);
            }

            const parsed = JSON.parse(jsonMatch[1] || jsonMatch[0]);

            // Validate response
            if (!parsed.pipeline || !["quick", "full", "chat"].includes(parsed.pipeline)) {
                throw new Error("Invalid pipeline value");
            }

            return parsed;

        } catch (error: any) {
            logger.warn(`Router analysis failed: ${error.message}. Using fallback logic.`);
            return this.getDefaultDecision(prompt);
        }
    }

    /**
     * Fallback decision logic based on simple heuristics
     */
    private getDefaultDecision(prompt: string): RouteDecision {
        const lowerPrompt = prompt.toLowerCase();

        // Keywords that suggest continuation of previous generation
        const continuationKeywords = ["continue", "finish", "complete", "keep going", "proceed", "resume"];
        const isContinuationRequest = continuationKeywords.some(kw =>
            lowerPrompt.includes(kw) &&
            (lowerPrompt.includes("request") || lowerPrompt.includes("task") || lowerPrompt.includes("job") ||
             lowerPrompt.includes("generation") || lowerPrompt.includes("building") || lowerPrompt.includes("it") ||
             prompt.split(" ").length < 10) // Short continuation requests
        );

        if (isContinuationRequest) {
            return {
                pipeline: "quick",
                reason: "Continuation request - routing to QUICK to maintain generation context",
                confidence: 0.85,
                metadata: { estimatedComplexity: "simple", requiresPlanning: false }
            };
        }

        // Keywords that suggest a conversational (non-generation) message
        const chatKeywords = ["hi", "hello", "hey", "how are you", "what can you", "who are you", "what do you", "help me understand", "explain", "tell me about", "what is", "how does", "thanks", "thank you", "ok", "okay", "cool", "nice", "great"];
        const isChatMessage = chatKeywords.some(kw => lowerPrompt === kw || lowerPrompt.startsWith(kw + " ") || lowerPrompt.startsWith(kw + ",") || lowerPrompt.startsWith(kw + "!") || lowerPrompt.startsWith(kw + "?"))
            || (!lowerPrompt.includes("build") && !lowerPrompt.includes("create") && !lowerPrompt.includes("make") && !lowerPrompt.includes("generate") && !lowerPrompt.includes("design") && !lowerPrompt.includes("add") && !lowerPrompt.includes("implement") && prompt.split(" ").length < 8);
        if (isChatMessage) {
            return {
                pipeline: "chat",
                reason: "Message appears to be conversational, not a build request",
                confidence: 0.8,
                metadata: { estimatedComplexity: "simple", requiresPlanning: false }
            };
        }

        // Keywords that suggest complexity
        const complexKeywords = [
            "app", "application", "dashboard", "platform",
            "multi-page", "multiple pages", "routing", "navigation",
            "authentication", "auth", "login system",
            "checkout", "payment", "cart",
            "database", "backend", "api integration",
            "flow", "wizard", "multi-step"
        ];

        // Keywords that suggest simplicity
        const simpleKeywords = [
            "component", "button", "form", "card",
            "single page", "landing page", "hero section",
            "404", "error page", "loading spinner"
        ];

        const hasComplexKeyword = complexKeywords.some(kw => lowerPrompt.includes(kw));
        const hasSimpleKeyword = simpleKeywords.some(kw => lowerPrompt.includes(kw));

        // Length heuristic: Very short prompts are usually simple
        const isShort = prompt.split(" ").length < 15;

        if (hasComplexKeyword && !hasSimpleKeyword) {
            return {
                pipeline: "full",
                reason: "Detected complexity keywords requiring planning",
                confidence: 0.7,
                metadata: {
                    estimatedComplexity: "complex",
                    requiresPlanning: true,
                    suggestedApproach: "Use architect/planner for proper structure"
                }
            };
        }

        if (hasSimpleKeyword || isShort) {
            return {
                pipeline: "quick",
                reason: "Simple request suitable for direct generation",
                confidence: 0.8,
                metadata: {
                    estimatedComplexity: "simple",
                    requiresPlanning: false,
                    suggestedApproach: "Direct component generation"
                }
            };
        }

        // Default to quick for ambiguous cases (better UX)
        return {
            pipeline: "quick",
            reason: "Ambiguous request, defaulting to quick generation (can escalate if needed)",
            confidence: 0.5,
            metadata: {
                estimatedComplexity: "medium",
                requiresPlanning: false,
                suggestedApproach: "Try quick generation first, escalate if too complex"
            }
        };
    }
}
