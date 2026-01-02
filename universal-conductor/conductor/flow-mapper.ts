/**
 * Flow Mapper (Phase 1)
 * 
 * Analyzes skeleton.json to:
 * - Group frames into semantic flows
 * - Detect component reuse patterns
 * - Determine build order based on dependencies
 * 
 * Output: internal_plan.json (not shown to user)
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import * as fs from "fs";
import * as path from "path";
import { logger } from "./utils/logger.js";
import type { SkeletonData } from "../context-layer/figma-modules/extractors/skeleton-extractor.js";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");

export interface Flow {
    id: string;
    name: string;
    frames: string[];       // Frame names
    frameIds: string[];     // Frame IDs
    buildPriority: number;
    dependencies: string[]; // Flow IDs this depends on
    provides: string[];     // What capabilities this flow provides
}

export interface InternalPlan {
    flows: Flow[];
    buildOrder: string[];   // Flow IDs in execution order
    explicitComponents: Array<{
        name: string;
        id: string;
        usedInFrames: number;
    }>;
}

export class FlowMapper {
    private llm: any;

    constructor() {
        const apiKey = process.env.GOOGLE_API_KEY;

        if (!apiKey) {
            throw new Error(
                "GOOGLE_API_KEY not found in environment. " +
                "Please set it in .env file or export it."
            );
        }

        if (apiKey) {
            console.log(`Debug: Using API Key starting with ${apiKey.substring(0, 4)}...`);
            this.llm = genAI.getGenerativeModel({
                model: "gemini-2.5-flash-lite",
                generationConfig: {
                    temperature: 0.3,
                }
            });
        }
    }

    /**
     * Analyze skeleton and map flows
     */
    async analyze(
        fileKey: string,
        userRequirements: any
    ): Promise<InternalPlan> {
        logger.action("Phase 1: Flow Mapping");
        console.log("─".repeat(50));

        // Load skeleton.json (lean structure)
        const cacheDir = path.resolve(process.cwd(), `context-layer/cache/figma-${fileKey}`);
        const skeletonPath = path.join(cacheDir, "skeleton.json");

        if (!fs.existsSync(skeletonPath)) {
            throw new Error(`Skeleton not found. Run Phase 0 ingestion first.`);
        }

        const skeleton: SkeletonData = JSON.parse(fs.readFileSync(skeletonPath, "utf-8"));
        logger.info(`Loaded skeleton: ${skeleton.name}`);

        // Extract frame list
        const frames = this.extractFrames(skeleton);
        logger.info(`Found ${frames.length} frames`);

        // Detect component reuse
        const components = this.detectComponents(skeleton);
        logger.info(`Detected ${components.length} reusable components`);

        // Build LLM prompt
        const prompt = this.buildFlowMappingPrompt(
            skeleton,
            frames,
            components,
            userRequirements
        );

        // Generate flow mapping
        logger.info("Analyzing flows with LLM...");

        let result;
        let retries = 5;
        while (retries > 0) {
            try {
                result = await this.llm.generateContent(prompt);
                break;
            } catch (error: any) {
                const isRateLimit =
                    error.status === 429 ||
                    error.status === 503 ||
                    (error.message && error.message.includes('429')) ||
                    (error.message && error.message.includes('Too Many Requests'));

                if (isRateLimit && retries > 1) {
                    logger.info(`Rate limited. Waiting 60s... (${retries - 1} left)`);
                    await new Promise(resolve => setTimeout(resolve, 60000));
                    retries--;
                } else {
                    console.error('LLM Error:', error);
                    throw error;
                }
            }
        }

        // Ensure result is defined, though the retry loop throw should cover it
        if (!result || !result.response) {
            throw new Error("Failed to generate content from LLM");
        }

        const response = result.response.text();

        // Parse JSON response
        const flows = this.parseFlowResponse(response);
        logger.success(`Mapped ${flows.length} flows`);

        // Determine build order
        const buildOrder = this.determineBuildOrder(flows);
        logger.info(`Build order: ${buildOrder.join(" → ")}`);

        const internalPlan: InternalPlan = {
            flows,
            buildOrder,
            explicitComponents: components
        };

        // Save internal plan
        this.saveInternalPlan(fileKey, internalPlan);

        return internalPlan;
    }

    /**
     * Extract frames from skeleton
     */
    private extractFrames(skeleton: SkeletonData): Array<{ id: string; name: string }> {
        const frames: Array<{ id: string; name: string }> = [];

        for (const node of skeleton.nodes) {
            if (node.children) {
                for (const child of node.children) {
                    if (child.type === "FRAME") {
                        frames.push({
                            id: child.id,
                            name: child.name
                        });
                    }
                }
            }
        }

        return frames;
    }

    /**
     * Detect reusable components from INSTANCE nodes
     */
    private detectComponents(skeleton: SkeletonData): Array<{
        name: string;
        id: string;
        usedInFrames: number;
    }> {
        const componentUsage = new Map<string, { name: string; count: number }>();

        const traverse = (node: any) => {
            if (node.type === "INSTANCE" && node.componentId) {
                const existing = componentUsage.get(node.componentId);
                if (existing) {
                    existing.count++;
                } else {
                    componentUsage.set(node.componentId, {
                        name: node.name,
                        count: 1
                    });
                }
            }

            if (node.children) {
                node.children.forEach(traverse);
            }
        };

        skeleton.nodes.forEach(traverse);

        return Array.from(componentUsage.entries())
            .map(([id, data]) => ({
                name: data.name,
                id,
                usedInFrames: data.count
            }))
            .filter(c => c.usedInFrames > 1)  // Only components used in multiple places
            .sort((a, b) => b.usedInFrames - a.usedInFrames);
    }

    /**
     * Build LLM prompt for flow mapping
     */
    private buildFlowMappingPrompt(
        skeleton: SkeletonData,
        frames: Array<{ id: string; name: string }>,
        components: Array<{ name: string; id: string; usedInFrames: number }>,
        userRequirements: any
    ): string {
        return `You are a technical architect. Analyze this Figma design structure and group frames into semantic flows.

PROJECT CONTEXT:
- User Description: "${userRequirements.description || 'Web application'}"
- Project Type: ${userRequirements.projectType}
- Tech Stack: ${JSON.stringify(userRequirements.techStack)}

FRAMES FOUND:
${frames.map(f => `- ${f.name} (${f.id})`).join('\n')}

REUSABLE COMPONENTS DETECTED:
${components.map(c => `- ${c.name} (used in ${c.usedInFrames} frames)`).join('\n')}

STRUCTURE (Skeleton):
${JSON.stringify(skeleton, null, 2).substring(0, 5000)}... (truncated)

TASK:
Group these frames into semantic user flows. Consider:
1. Common naming patterns (Login/Signup → Auth flow)
2. Similar component usage (frames with same header/footer)
3. User journey logic (Browse → Detail → Cart → Checkout)
4. Dependencies (Auth must come before Profile)

OUTPUT FORMAT (strict JSON):
{
  "flows": [
    {
      "id": "auth",  // lowercase, no spaces
      "name": "Authentication",  // Human readable
      "frames": ["Login", "Signup"],  // Frame names
      "frameIds": ["6:1", "6:2"],
      "buildPriority": 1,  // Lower = build first
      "dependencies": [],  // Flow IDs this depends on
      "provides": ["user session", "authentication state"]
    },
    ...
  ]
}

RULES:
- Assign buildPriority based on dependencies (independent flows = 1)
- Keep flow IDs short and descriptive
- List what each flow "provides" for other flows
- If frames look like design docs (Typography, Icons), mention in separate flow with low priority

Generate the flow mapping now:`;
    }

    /**
     * Parse LLM response
     */
    private parseFlowResponse(response: string): Flow[] {
        // Extract JSON from markdown code blocks if present
        const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/);
        const jsonStr = jsonMatch ? jsonMatch[1] : response;

        try {
            const parsed = JSON.parse(jsonStr);
            return parsed.flows || [];
        } catch (error) {
            logger.error("Failed to parse flow response");
            console.error("Response:", response);
            throw error;
        }
    }

    /**
     * Determine build order from flow dependencies
     */
    private determineBuildOrder(flows: Flow[]): string[] {
        // Topological sort
        const order: string[] = [];
        const visited = new Set<string>();
        const temp = new Set<string>();

        const visit = (flowId: string) => {
            if (temp.has(flowId)) {
                throw new Error(`Circular dependency detected involving ${flowId}`);
            }
            if (visited.has(flowId)) {
                return;
            }

            temp.add(flowId);

            const flow = flows.find(f => f.id === flowId);
            if (flow && flow.dependencies) {
                for (const dep of flow.dependencies) {
                    visit(dep);
                }
            }

            temp.delete(flowId);
            visited.add(flowId);
            order.push(flowId);
        };

        // Visit all flows
        for (const flow of flows) {
            if (!visited.has(flow.id)) {
                visit(flow.id);
            }
        }

        return order;
    }

    /**
     * Save internal plan (not shown to user)
     */
    private saveInternalPlan(fileKey: string, plan: InternalPlan) {
        const outputDir = path.resolve(process.cwd(), "output");
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const planPath = path.join(outputDir, `internal_plan_${fileKey}.json`);
        fs.writeFileSync(planPath, JSON.stringify(plan, null, 2));

        logger.success(`Saved internal plan: ${planPath}`);
    }
}
