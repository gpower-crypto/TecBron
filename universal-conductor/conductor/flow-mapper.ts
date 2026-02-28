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

export type FrameType = 'PAGE' | 'LAYOUT_COMPONENT' | 'SECTION';

export interface FrameClassification {
    frameId: string;
    frameName: string;
    type: FrameType;
    parentFrameId?: string; // For SECTIONs, reference to parent PAGE
}

export interface InternalPlan {
    flows: Flow[];
    buildOrder: string[];   // Flow IDs in execution order
    explicitComponents: Array<{
        name: string;
        id: string;
        usedInFrames: number;
    }>;
    frameClassifications: FrameClassification[];
}

export class FlowMapper {
    private llm: any;
    private costTracker?: any; // Cost tracker for pipeline billing

    constructor(costTracker?: any) {
        const apiKey = process.env.GOOGLE_API_KEY;

        if (!apiKey) {
            throw new Error(
                "GOOGLE_API_KEY not found in environment. " +
                "Please set it in .env file or export it."
            );
        }

        this.costTracker = costTracker;

        if (apiKey) {
            console.log(`Debug: Using API Key starting with ${apiKey.substring(0, 4)}...`);
            // Using Gemini 2.5 Flash for structured reasoning
            // Great for pattern-based tasks: component breakdown, layout mapping, build order
            // Much cheaper than Pro ($0.30/$2.50 vs $1.25/$10.00), same quality for this task
            this.llm = genAI.getGenerativeModel({
                model: "gemini-2.5-flash",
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

        // Pre-classify frames based on structure (will be refined by LLM)
        const structuralClassifications = this.classifyFrames(filteredSkeleton);
        logger.info(`Pre-classified ${structuralClassifications.length} frames (structural analysis)`);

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

        // Log token usage with cache metadata
        logger.info(`DEBUG: usageMetadata exists? ${!!result.response.usageMetadata}`);
        if (result.response.usageMetadata) {
            logger.info(`DEBUG: usageMetadata = ${JSON.stringify(result.response.usageMetadata)}`);
            const usage = result.response.usageMetadata;
            const inputTokens = usage.promptTokenCount || 0;
            const outputTokens = usage.candidatesTokenCount || 0;
            const cachedTokens = usage.cachedContentTokenCount || 0;

            logger.tokens({
                inputTokens,
                outputTokens,
                totalTokens: usage.totalTokenCount || 0,
                cachedTokens,
                model: 'gemini-2.5-flash',
                operation: 'flow-mapping',
                timestamp: new Date()
            });

            // 💰 Track cost for pipeline billing
            if (this.costTracker) {
                this.costTracker.trackTurn({
                    model: 'gemini-2.5-flash',
                    inputTokens,
                    outputTokens,
                    cachedTokens
                });
            }
        } else {
            logger.warn('usageMetadata not found in response - token tracking unavailable');
        }

        // Parse JSON response
        const { flows, llmClassifications } = this.parseFlowResponse(response);

        // Validate: Filter out flows that reference frames not in our input
        const validFrameIds = new Set(frames.map(f => f.id));
        const validFlows = flows.filter(flow => {
            // Keep only frame IDs that exist in our input
            const validFrameIdsForFlow = flow.frameIds.filter(id => validFrameIds.has(id));
            if (validFrameIdsForFlow.length === 0) {
                logger.warn(`⚠️  Flow "${flow.name}" references no valid frames - skipping`);
                return false;
            }
            if (validFrameIdsForFlow.length !== flow.frameIds.length) {
                logger.warn(`⚠️  Flow "${flow.name}" had ${flow.frameIds.length - validFrameIdsForFlow.length} invalid frame IDs - filtered`);
                flow.frameIds = validFrameIdsForFlow;
                flow.frames = flow.frames.filter((_, i) => validFrameIds.has(flow.frameIds[i]));
            }
            return true;
        });

        // Filter classifications to only include frames from our input
        const validClassifications = llmClassifications.filter(c => {
            const isValid = validFrameIds.has(c.frameId);
            if (!isValid) {
                logger.warn(`⚠️  LLM classified frame "${c.frameName}" (${c.frameId}) which wasn't in input - ignoring`);
            }
            return isValid;
        });

        logger.success(`Mapped ${validFlows.length} flows (${flows.length - validFlows.length} invalid flows filtered)`);

        // Merge LLM classifications with structural ones
        // LLM classifications override structural ones for top-level frames
        const frameClassifications = this.mergeClassifications(structuralClassifications, validClassifications);
        logger.info(`Classified ${frameClassifications.length} frames (LLM-refined):`);
        const classificationSummary = frameClassifications.reduce((acc, fc) => {
            acc[fc.type] = (acc[fc.type] || 0) + 1;
            return acc;
        }, {} as Record<FrameType, number>);
        logger.info(`  - ${classificationSummary.PAGE || 0} PAGE(s)`);
        logger.info(`  - ${classificationSummary.LAYOUT_COMPONENT || 0} LAYOUT_COMPONENT(s)`);
        logger.info(`  - ${classificationSummary.SECTION || 0} SECTION(s)`);

        // Determine build order
        const buildOrder = this.determineBuildOrder(validFlows);
        logger.info(`Build order: ${buildOrder.join(" → ")}`);

        const internalPlan: InternalPlan = {
            flows: validFlows,
            buildOrder,
            explicitComponents: components,
            frameClassifications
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
     * Merge LLM classifications with structural ones
     * LLM classifications override for top-level frames, structural rules handle nested frames
     */
    private mergeClassifications(
        structural: FrameClassification[],
        llmClassifications: FrameClassification[]
    ): FrameClassification[] {
        const llmMap = new Map(llmClassifications.map(c => [c.frameId, c]));

        return structural.map(structuralClass => {
            // For SECTIONs (nested frames), always use structural classification
            if (structuralClass.type === 'SECTION') {
                return structuralClass;
            }

            // For top-level frames, prefer LLM classification if available
            const llmClass = llmMap.get(structuralClass.frameId);
            if (llmClass) {
                return llmClass;
            }

            // Fallback to structural classification
            return structuralClass;
        });
    }

    /**
     * Classify frames based on Figma hierarchy
     *
     * Rules:
     * 1. Top-level frames with nested FRAME children = PAGE (parent), children = SECTION
     * 2. Top-level frames matching layout patterns = LAYOUT_COMPONENT
     * 3. Top-level frames without nested FRAMEs = PAGE
     */
    private classifyFrames(skeleton: SkeletonData): FrameClassification[] {
        const classifications: FrameClassification[] = [];
        const layoutPatterns = /^(header|footer|nav|navigation|sidebar|menu)$/i;

        for (const page of skeleton.nodes) {
            if (!page.children) continue;

            for (const frame of page.children) {
                if (frame.type !== "FRAME") continue;

                // Check if this frame has nested FRAME children
                const nestedFrames = frame.children?.filter(child => child.type === "FRAME") || [];

                if (nestedFrames.length > 0) {
                    // Parent frame is a PAGE
                    classifications.push({
                        frameId: frame.id,
                        frameName: frame.name,
                        type: 'PAGE'
                    });

                    // Nested frames are SECTIONs
                    for (const nestedFrame of nestedFrames) {
                        classifications.push({
                            frameId: nestedFrame.id,
                            frameName: nestedFrame.name,
                            type: 'SECTION',
                            parentFrameId: frame.id
                        });
                    }
                } else if (layoutPatterns.test(frame.name)) {
                    // Layout component (header, footer, nav, etc.)
                    classifications.push({
                        frameId: frame.id,
                        frameName: frame.name,
                        type: 'LAYOUT_COMPONENT'
                    });
                } else {
                    // Regular page without nested frames
                    classifications.push({
                        frameId: frame.id,
                        frameName: frame.name,
                        type: 'PAGE'
                    });
                }
            }
        }

        return classifications;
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
- Set build priority based on dependencies (independent frames first, dependent frames later)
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
  ],
  "frameClassifications": [
    {
      "frameId": "6:1",
      "frameName": "Login",
      "type": "PAGE"
    },
    {
      "frameId": "6:100",
      "frameName": "Main Header",
      "type": "LAYOUT_COMPONENT"
    }
  ]
}

CLASSIFICATION RULES:
Classify each top-level frame as:
- "PAGE": Main content pages - standalone pages with full layouts
- "LAYOUT_COMPONENT": Reusable layout elements that appear across multiple pages

CRITICAL RULES:
- ONLY use frames from the "FIGMA ARCHITECTURE" section above - DO NOT invent or assume additional frames
- ONLY classify frames that are explicitly listed in the frames array
- Keep flow IDs short and descriptive
- List what each flow "provides" for other flows
- Assign each provided frame to exactly one Flow
- Respect the User Intent in your grouping logic`;
    }

    /**
     * Parse LLM response
     */
    private parseFlowResponse(response: string): {
        flows: Flow[];
        llmClassifications: FrameClassification[]
    } {
        // Extract JSON from markdown code blocks if present
        const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/);
        const jsonStr = jsonMatch ? jsonMatch[1] : response;

        try {
            const parsed = JSON.parse(jsonStr);
            return {
                flows: parsed.flows || [],
                llmClassifications: parsed.frameClassifications || []
            };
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
