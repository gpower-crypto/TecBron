import { GoogleGenerativeAI } from "@google/generative-ai";
import * as fs from "fs";
import * as path from "path";
import { logger } from "./utils/logger.js";
import type { InternalPlan } from "./flow-mapper.js";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");

export class PlanWriter {
    private llm: any;

    constructor() {
        const apiKey = process.env.GOOGLE_API_KEY;
        if (apiKey) {
            // Using Gemini 2.5 Flash for structured planning
            // Great for creating implementation plans, roadmaps, and technical docs
            // Much cheaper than Pro ($0.30/$2.50 vs $1.25/$10.00), same quality for this task
            this.llm = genAI.getGenerativeModel({
                model: "gemini-2.5-flash",
            });
        }
    }

    async generate(fileKey: string, plan: InternalPlan, userDescription: string, userRequirements: any): Promise<string> {
        logger.action("Phase 1.5: Generating Agentic User Plan");

        // 1. Build the prompt for the Architecture Plan
        const prompt = `You are an expert AI Software Architect.
Create a clean, structured implementation plan based on the user's request and the technical analysis.

USER REQUEST:
"${userDescription}"

TECHNICAL ANALYSIS:
${JSON.stringify({
            flows: plan.flows.map(f => ({
                name: f.name,
                phase: f.buildPriority,
                features: f.provides,
                screens: f.frames
            })),
            stack: userRequirements.techStack
        }, null, 2)}

TASK:
Write a "Project Implementation Plan" in Markdown.
Target Audience: A pragmatic developer ("vibe coder") who wants to see the roadmap clearly.

STRUCTURE:
1. **Executive Summary**: 1-2 sentences on what we are building.
2. **Architecture Overview**: Brief bullet points on the stack (${userRequirements.techStack?.frontend?.framework ?? userRequirements.stack?.frontend ?? "React + TypeScript + Tailwind CSS"}) and key technical decisions.
3. **Phased Build Roadmap**: Group the flows by phase. For each phase:
   - Clear Heading (e.g., "Phase 1: Foundation")
   - Bullet points of what will be built and *why* (value/function).
   - Mention key screens involved.
4. **Conclusion**: A brief "Ready to build" statement.

TONE: Helpful, clear, technical but accessible. Avoid corporate speak or "PM fluff". 
OUTPUT: Pure Markdown.
`;

        // 2. Generate content
        let markdown = "";
        try {
            const result = await this.llm.generateContent(prompt);
            markdown = result.response.text();

            // Log token usage with cache metadata
            if (result.response.usageMetadata) {
                const usage = result.response.usageMetadata;
                logger.tokens({
                    inputTokens: usage.promptTokenCount || 0,
                    outputTokens: usage.candidatesTokenCount || 0,
                    totalTokens: usage.totalTokenCount || 0,
                    cachedTokens: usage.cachedContentTokenCount || 0,
                    model: 'gemini-2.0-flash-exp',
                    operation: 'plan-writing',
                    timestamp: new Date()
                });
            }
        } catch (error) {
            logger.error("Failed to generate agentic plan, falling back to static template", error);
            markdown = this.fallbackBuildMarkdown(plan, userDescription);
        }

        // 3. Save to artifacts
        this.savePlanArtifact(fileKey, markdown);

        return markdown;
    }

    private fallbackBuildMarkdown(plan: InternalPlan, userDescription: string): string {
        // ... (Original Code for fallback) ...
        const timestamp = new Date().toLocaleString();
        let md = `# Build Plan: ${userDescription}\n\n> Generated on ${timestamp}\n\n`;
        md += `## 🏗️ Execution Strategy\nWe have identified **${plan.flows.length} distinct flows**.\n\n`;
        plan.flows.sort((a, b) => a.buildPriority - b.buildPriority).forEach(flow => {
            md += `### Phase ${flow.buildPriority}: ${flow.name}\n`;
            md += `**Goal:** ${flow.provides.join(', ')}.\n`;
            md += `**Frames:** ${flow.frames.join(', ')}\n\n`;
        });
        return md;
    }

    private savePlanArtifact(fileKey: string, content: string) {
        const outputDir = path.resolve(process.cwd(), "output");
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }
        const filePath = path.join(outputDir, `build_plan_${fileKey}.md`);
        fs.writeFileSync(filePath, content);
        logger.success(`Narrative plan saved: ${filePath}`);
    }
}
