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
import { ingestFigmaFile } from "./figma-ingester.js";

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
            // Using Gemini 2.5 Pro for complex architectural reasoning
            // Best for analyzing design patterns and planning build order
            this.llm = genAI.getGenerativeModel({
                model: "gemini-2.5-pro",
                generationConfig: {
                    temperature: 0.3,
                }
            });
        }
    }

    /**
     * Analyze skeleton and map flows
     * @param figmaFrameIds - Optional list of frame node IDs selected by the user.
     *                        When provided, only those frames are planned and built.
     *                        When absent / empty, all frames in the file are used.
     * @param projectId - Project UUID for database caching (skeleton, styles)
     */
    async analyze(
        fileKey: string,
        userRequirements: any,
        figmaFrameIds?: string[],
        figmaToken?: string,
        projectId?: string
    ): Promise<InternalPlan> {
        logger.action("Phase 1: Flow Mapping");
        console.log("─".repeat(50));

        // Phase 0: ensure skeleton exists — ingest on-demand (database-backed)
        logger.info(`Fetching skeleton for ${fileKey}...`);
        const skeleton: SkeletonData = await ingestFigmaFile(fileKey, projectId, figmaToken);
        logger.info(`Loaded skeleton: ${skeleton.name}`);

        // Extract frame list — filter to user's selection when provided
        const allFrames = this.extractFrames(skeleton);
        const selectedSet = figmaFrameIds && figmaFrameIds.length > 0
            ? new Set(figmaFrameIds)
            : null;
        const frames = selectedSet
            ? allFrames.filter(f => selectedSet.has(f.id))
            : allFrames;

        if (selectedSet) {
            logger.info(`Frame filter applied: ${frames.length} / ${allFrames.length} selected`);
        } else {
            logger.info(`Found ${frames.length} frames (no filter — building all)`);
        }

        if (frames.length === 0) {
            throw new Error("No matching frames found. Check the selected frame IDs.");
        }

        // Filter skeleton to only include selected frames (CRITICAL FIX)
        // If user selected specific frames, only show those to the LLM
        const filteredSkeleton = selectedSet
            ? this.filterSkeletonToFrames(skeleton, selectedSet)
            : skeleton;

        // Detect component reuse (use filtered skeleton)
        const components = this.detectComponents(filteredSkeleton);
        logger.info(`Detected ${components.length} reusable components`);

        // Build LLM prompt with FILTERED skeleton (not full skeleton)
        const prompt = this.buildFlowMappingPrompt(
            filteredSkeleton,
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
     * Filter skeleton to only include selected frames
     * This prevents the LLM from creating flows for unselected frames
     */
    private filterSkeletonToFrames(skeleton: SkeletonData, selectedFrameIds: Set<string>): SkeletonData {
        const filteredNodes = skeleton.nodes.map(page => {
            if (!page.children) return page;

            // Keep only children (frames) that are in the selected set
            const filteredChildren = page.children.filter(child =>
                child.type === "FRAME" && selectedFrameIds.has(child.id)
            );

            return {
                ...page,
                children: filteredChildren
            };
        }).filter(page => page.children && page.children.length > 0); // Remove pages with no selected frames

        return {
            name: skeleton.name,
            nodes: filteredNodes
        };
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
        userRequirements: any,
        userInput: string = ""
    ): string {
        return `You are a Senior Technical Architect. Analyze this Figma design structure and User Intent to create a structured build plan.

INPUT CONTEXT:
1. USER INTENT (The "North Star"):
   "${userInput}"
   - Requirements: ${JSON.stringify(userRequirements)}

2. FIGMA ARCHITECTURE:
   - Frames: ${frames.map(f => `- ${f.name} (${f.id})`).join('\n')}
   - Reusable Components: ${components.map(c => `- ${c.name} (${c.usedInFrames} uses)`).join('\n')}

3. COMPLETE FIGMA SKELETON (Full Structure):
   ${JSON.stringify(skeleton, null, 2)}

TASK:
Map these frames into logical "User Flows" for development.
- Group related frames (e.g. Login + Signup -> "Auth Flow")
- Determine dependencies (e.g. "Checkout" depends on "Cart" and "Auth")
- Set build priority (Foundation first, then core features)
- IGNORE frames marked as skipped in requirements: ${JSON.stringify(userRequirements.framesToSkip || [])}

OUTPUT FORMAT (strict JSON):
{
  "flows": [
    {
      "id": "auth",
      "name": "Authentication",
      "frames": ["Login", "Signup"],
      "frameIds": ["6:1", "6:2"],
      "buildPriority": 1,
      "dependencies": [],
      "provides": ["user session", "authentication state"]
    }
  ]
}

RULES:
- Keep flow IDs short and descriptive
- List what each flow "provides" for other flows
- Ensure every visible frame is assigned to a Flow
- Respect the User Intent in your grouping logic`;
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
