/**
 * Planner (The Architect)
 * Analyzes Figma designs and generates master_plan.json
 * 
 * REFACTORED: Now uses figma-developer-mcp library functions directly
 * No MCP server overhead - perfect for web agent platform
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { simplifyRawFigmaObject, allExtractors } from "figma-developer-mcp";
import { logger } from "./utils/logger.js";

const FIGMA_API_BASE = "https://api.figma.com/v1";

export interface MasterPlan {
  fileKey: string;
  tokens: {
    colors: Record<string, string>;
    typography: Record<string, any>;
    spacing: number[];
    breakpoints?: Record<string, number>;
  };
  components: string[];
  pages: Array<{
    name: string;
    nodeId: string;
    route: string;
  }>;
  component_registry: Record<string, string>;
  database_schema?: Record<string, any>;
  build_order: string[];
}

export class Planner {
  private llm: any;
  private figmaApiKey: string;

  constructor() {
    const googleApiKey = process.env.GOOGLE_API_KEY;
    const figmaApiKey = process.env.FIGMA_API_KEY;

    if (!googleApiKey) {
      throw new Error("GOOGLE_API_KEY not found in environment");
    }
    if (!figmaApiKey) {
      throw new Error("FIGMA_API_KEY not found in environment");
    }

    this.figmaApiKey = figmaApiKey;
    const genAI = new GoogleGenerativeAI(googleApiKey);
    this.llm = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
  }

  async analyze(fileKey: string): Promise<MasterPlan> {
    logger.action(`Starting Planning Phase for ${fileKey}`);

    logger.thought("Fetching design data from Figma API with normalization...");
    const simplifiedDesign = await this.fetchAndSimplifyFigmaData(fileKey);

    logger.success(`Fetched and normalized design data:`);
    logger.info(`  - Nodes: ${simplifiedDesign.nodes?.length || 0}`);
    logger.info(`  - Components: ${simplifiedDesign.components?.length || 0}`);
    logger.info(`  - Global styles (deduplicated): ${Object.keys(simplifiedDesign.globalVars?.styles || {}).length}`);
    logger.info(`  - Payload size: ${(JSON.stringify(simplifiedDesign).length / 1024).toFixed(2)} KB`);

    logger.thought("Now I will use Gemini to perform a deep architectural analysis of this normalized design.");
    const masterPlan = await this.generatePlanWithLLM(simplifiedDesign, fileKey);

    logger.success("Master Plan generated successfully.");

    return masterPlan;
  }

  /**
   * Fetch raw Figma data and apply normalization using figma-developer-mcp library
   */
  private async fetchAndSimplifyFigmaData(fileKey: string, depth: number = 2) {
    logger.info(`Calling Figma API: /files/${fileKey}?depth=${depth}`);

    const response = await fetch(`${FIGMA_API_BASE}/files/${fileKey}?depth=${depth}`, {
      headers: {
        "X-Figma-Token": this.figmaApiKey
      }
    });

    if (!response.ok) {
      throw new Error(`Figma API error: ${response.status} ${response.statusText}`);
    }

    const rawData = await response.json();
    logger.success("Raw Figma data fetched successfully");

    // Apply normalization using external library
    logger.info("Applying normalization with extractors...");
    const simplified = simplifyRawFigmaObject(rawData, allExtractors, {
      maxDepth: depth
    });

    logger.success("Normalization complete");

    return simplified;
  }

  private async generatePlanWithLLM(structure: any, fileKey: string): Promise<MasterPlan> {
    const prompt = this.buildAnalysisPrompt(structure);

    logger.info("Sending architectural prompt to Gemini...");
    const result = await this.llm.generateContent(prompt);
    const response = result.response.text();

    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) ||
      response.match(/```\n([\s\S]*?)\n```/);

    const planJson = jsonMatch ? jsonMatch[1] : response;

    try {
      const plan = JSON.parse(planJson);
      plan.fileKey = fileKey;

      logger.thought(`Analysis complete. I've identified ${plan.components.length} components and ${plan.pages.length} pages.`);
      if (plan.database_schema) {
        logger.thought(`Inferred database schema with tables: ${Object.keys(plan.database_schema).join(", ")}`);
      }

      return plan;
    } catch (error) {
      logger.error("Failed to parse LLM response", response);
      throw new Error("LLM did not return valid JSON");
    }
  }

  private buildAnalysisPrompt(structure: any): string {
    return "You are a Senior Software Architect and Figma Expert. Your mission is to analyze a Figma file structure and generate a comprehensive 'Master Plan' for building a fullstack application.\n\n" +
      "### ANALYSIS OBJECTIVES:\n" +
      "1. **Design Tokens:** Extract precise colors (hex), typography (families, sizes, weights), and consistent spacing intervals. Look for common breakpoints (e.g., Mobile: 375px, Desktop: 1440px).\n" +
      "2. **Component Architecture:** Identify reusable atoms (Buttons, Inputs) and complex molecules (Cards, Modals). Map component variants if visible.\n" +
      "3. **Page Composition:** Detect screens and map them to logical Next.js routes (e.g., 'Home' -> '/', 'Project Details' -> '/projects/:id').\n" +
      "4. **Database Intelligence:** Infer the data model. If you see a list of users with roles, infer a 'users' table with an 'role' enum. Map relationships (1:N, N:M) based on UI cues.\n" +
      "5. **Build Serialization:** Order the build topologically. Primitives first, then complex components, then pages.\n\n" +
      "### CONTEXT (Figma JSON Tree):\n" +
      "```json\n" + JSON.stringify(structure, null, 2).substring(0, 30000) + "\n```\n\n" +
      "*(Note: JSON truncated to 30k chars for context window; focus on top-level frames and visible hierarchies)*\n\n" +
      "### OUTPUT REQUIREMENTS:\n" +
      "Return ONLY a clean JSON object. No prose.\n" +
      "```json\n" +
      "{\n" +
      '  "tokens": {\n' +
      '    "colors": { "primary": "#hex", "accent": "#hex" },\n' +
      '    "typography": { "h1": "font size/weight", "p": "font size/weight" },\n' +
      '    "spacing": [4, 8, 16, 24, 32...],\n' +
      '    "breakpoints": { "mobile": 375, "desktop": 1440 }\n' +
      "  },\n" +
      '  "components": ["AtomicName", "MolecularName"],\n' +
      '  "pages": [{ "name": "Name", "nodeId": "id", "route": "/path" }],\n' +
      '  "component_registry": { "Name": "nodeId" },\n' +
      '  "database_schema": { "table_name": { "col": "type" } },\n' +
      '  "build_order": ["Dep1", "Dep2", "Page"]\n' +
      "}\n" +
      "```";
  }
}
