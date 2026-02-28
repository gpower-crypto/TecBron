/**
 * Planner (The Architect)
 * Analyzes Figma designs and generates master_plan.json
 * 
 * REFACTORED: Now uses figma-developer-mcp library functions directly
 * No MCP server overhead - perfect for web agent platform
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";
import { logger } from "./utils/logger.js";

const FIGMA_API_BASE = "https://api.figma.com/v1";

export interface MasterPlan {
  // Metadata
  fileKey: string;
  version: string;
  generatedAt: string;

  // Design Tokens (from Phase 0)
  tokens: {
    colors: Record<string, string>;
    typography: Record<string, any>;
    spacing: number[];
    breakpoints: Record<string, number>;
  };

  // Component Registry (ENHANCED - with dependencies and usage)
  component_registry: Array<{
    name: string;
    figmaNodeId: string;
    type: 'ATOM' | 'MOLECULE' | 'ORGANISM' | 'TEMPLATE';
    usedInFrames: string[];
    variants?: string[];
    props: Array<{
      name: string;
      type: string;
      optional: boolean;
    }>;
    dependencies: string[];
  }>;

  // Page Routes (with component usage and auth)
  page_routes: Array<{
    path: string;
    frameName: string;
    figmaNodeId: string;
    components: string[];
    requiresAuth: boolean;
    layout?: string;
  }>;

  // API Routes (NEW - backend endpoints)
  api_routes: Array<{
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    description: string;
    linkedFrames: string[];
    requestSchema?: Record<string, string>;
    responseSchema?: Record<string, string>;
  }>;

  // Database Schema (STRUCTURED - with relations)
  database_schema: {
    tables: Array<{
      name: string;
      columns: Array<{
        name: string;
        type: 'string' | 'number' | 'boolean' | 'date' | 'json';
        nullable: boolean;
        primary?: boolean;
        unique?: boolean;
        default?: any;
      }>;
      relations: Array<{
        to: string;
        type: 'one-to-one' | 'one-to-many' | 'many-to-many';
        foreignKey?: string;
      }>;
    }>;
  };

  // Build Order (PHASED - with reasoning)
  build_order: Array<{
    phase: number;
    name: string;
    items: string[];
    reason: string;
    dependencies: string[];
  }>;

  // Integrations (detected third-party services)
  integrations_needed: string[];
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
    // Using Gemini 2.5 Flash for structured reasoning
    // Great for pattern-based planning: design hierarchy, component breakdown, route planning
    // Much cheaper than Pro ($0.30/$2.50 vs $1.25/$10.00), same quality for this task
    this.llm = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  }


  async analyze(fileKey: string): Promise<MasterPlan> {
    logger.action(`Starting Planning Phase for ${fileKey}`);

    // Load from cache (Phase 0 already did the work!)
    logger.thought("Loading cached data from Phase 0 ingestion...");
    const cacheDir = `context-layer/cache/figma-${fileKey}`;
    const structure = this.loadCache(`${cacheDir}/structure.json`);
    const styles = this.loadCache(`${cacheDir}/styles.json`);
    const fullData = this.loadCache(`${cacheDir}/full-simplified-data.json`);

    if (!structure || !styles || !fullData) {
      logger.error("Cache not found! Please run: npx tsx scripts/ingest-figma.ts");
      throw new Error("Phase 0 ingestion required. Run `npx tsx scripts/ingest-figma.ts` first.");
    }

    logger.success(`Loaded cache:`);
    logger.info(`  - Frames: ${structure.frames.length}`);
    logger.info(`  - Colors: ${Object.keys(styles.colors).length}`);
    logger.info(`  - Typography styles: ${Object.keys(styles.typography).length}`);
    logger.info(`  - Full simplified data: ${(JSON.stringify(fullData).length / 1024).toFixed(2)} KB`);

    // No API calls needed - we already have ALL frames at depth 3 from Phase 0!
    logger.success(`✓ All ${structure.frames.length} frames already cached - no API calls needed`);

    // Build optimized LLM context with ALL frames
    const context = {
      fileInfo: {
        name: structure.name,
        frameCount: structure.frames.length,
        lastModified: structure.lastModified,
      },
      frameList: structure.frames.map((f: any) => ({ name: f.name, id: f.id, type: f.type })),
      designTokens: styles,
      fullStructure: fullData, // All 16 frames with depth-3 data
    };

    logger.info(`Context size: ${(JSON.stringify(context).length / 1024).toFixed(2)} KB`);

    logger.thought("Now I will use Gemini to perform a deep architectural analysis...");
    const masterPlan = await this.generatePlanWithLLM(context, fileKey);

    // Add metadata
    masterPlan.version = "1.0.0";
    masterPlan.generatedAt = new Date().toISOString();

    // Save to disk
    const planPath = await this.saveMasterPlan(masterPlan);

    logger.success("Master Plan generated successfully.");
    logger.info(`📄 Review at: ${planPath}`);

    return masterPlan;
  }

  /**
   * Load JSON from cache
   */
  private loadCache(filePath: string): any {
    try {
      const fs = require('fs');
      const path = require('path');
      const fullPath = path.resolve(process.cwd(), filePath);
      const data = fs.readFileSync(fullPath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      return null;
    }
  }

  /**
   * Intelligently sample N frames from the file
   * Strategy: Pick diverse frames covering different page types
   */
  private intelligentSample(frames: any[], count: number): string[] {
    if (frames.length <= count) {
      return frames.map(f => f.id);
    }

    // Prioritize certain frame types
    const priorities = [
      'Landing', 'Home', 'Dashboard',   // High priority
      'Product', 'Listing', 'Detail',    // Medium priority
      'About', 'Contact', 'Settings',    // Low priority
    ];

    const prioritized: any[] = [];
    const remaining: any[] = [];

    frames.forEach(frame => {
      const priority = priorities.findIndex(p =>
        frame.name.toLowerCase().includes(p.toLowerCase())
      );
      if (priority !== -1) {
        prioritized.push({ frame, priority });
      } else {
        remaining.push(frame);
      }
    });

    // Sort by priority
    prioritized.sort((a, b) => a.priority - b.priority);

    // Take top priority frames + evenly distributed remaining
    const selected = prioritized.slice(0, count).map(p => p.frame);
    const needed = count - selected.length;

    if (needed > 0) {
      const step = Math.floor(remaining.length / needed);
      for (let i = 0; i < needed && i * step < remaining.length; i++) {
        selected.push(remaining[i * step]);
      }
    }

    return selected.map(f => f.id);
  }

  /**
   * Fetch a single node with full depth (from cache or API)
   */
  private async fetchNode(fileKey: string, nodeId: string): Promise<any> {
    // Check cache first
    const cacheDir = `context-layer/cache/figma-${fileKey}/nodes`;
    const cachePath = `${cacheDir}/${nodeId.replace(/:/g, '_')}.json`;

    const cached = this.loadCache(cachePath);
    if (cached) {
      logger.info(`  ✓ ${nodeId} (cached)`);
      return cached;
    }

    // Fetch from API if not cached
    logger.info(`  → ${nodeId} (fetching...)`);
    const response = await fetch(`${FIGMA_API_BASE}/files/${fileKey}/nodes?ids=${nodeId}`, {
      headers: {
        "X-Figma-Token": this.figmaApiKey
      }
    });

    if (!response.ok) {
      throw new Error(`Figma API error: ${response.status} ${response.statusText}`);
    }

    const rawData = await response.json();
    const simplified = simplifyRawFigmaObject(rawData, allExtractors);

    // Save to cache
    const fs = require('fs');
    const path = require('path');
    const fullCacheDir = path.resolve(process.cwd(), cacheDir);
    if (!fs.existsSync(fullCacheDir)) {
      fs.mkdirSync(fullCacheDir, { recursive: true });
    }
    fs.writeFileSync(
      path.resolve(process.cwd(), cachePath),
      JSON.stringify(simplified, null, 2)
    );

    return simplified;
  }


  private async generatePlanWithLLM(structure: any, fileKey: string): Promise<MasterPlan> {
    const prompt = this.buildAnalysisPrompt(structure);

    logger.info("Sending architectural prompt to Gemini...");
    const result = await this.llm.generateContent(prompt);
    const response = result.response.text();

    // Log token usage with cache metadata
    logger.info(`DEBUG: usageMetadata exists? ${!!result.response.usageMetadata}`);
    if (result.response.usageMetadata) {
      logger.info(`DEBUG: usageMetadata = ${JSON.stringify(result.response.usageMetadata)}`);
      const usage = result.response.usageMetadata;
      logger.tokens({
        inputTokens: usage.promptTokenCount || 0,
        outputTokens: usage.candidatesTokenCount || 0,
        totalTokens: usage.totalTokenCount || 0,
        cachedTokens: usage.cachedContentTokenCount || 0,
        model: 'gemini-2.5-flash',
        operation: 'planning',
        timestamp: new Date()
      });
    } else {
      logger.warn('usageMetadata not found in response - token tracking unavailable');
    }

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

  /**
   * Save master plan to disk
   */
  private async saveMasterPlan(plan: MasterPlan): Promise<string> {
    const fs = require('fs');
    const path = require('path');

    const outputDir = path.resolve(process.cwd(), 'output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const outputPath = path.join(outputDir, 'master_plan.json');
    fs.writeFileSync(outputPath, JSON.stringify(plan, null, 2));

    logger.success(`Master Plan saved to: ${outputPath}`);
    return outputPath;
  }

  private buildAnalysisPrompt(structure: any): string {
    return `You are a Senior Software Architect and Figma Expert. Your mission is to analyze a Figma file structure and generate a comprehensive 'Master Plan' for building a fullstack e-commerce application.

### CRITICAL ANALYSIS OBJECTIVES:

**1. COMPONENT ARCHITECTURE (The "Bucket of Bricks")**
- Identify ALL reusable UI components (Header, Footer, ProductCard, UserCard, etc.)
- Classify components using Atomic Design:
  * ATOM: Buttons, Inputs, Icons, Badges (no dependencies)
  * MOLECULE: SearchBar (Input + Button), UserCard (Avatar + Text)
  * ORGANISM: Header (Logo + Nav + SearchBar + UserCard), ProductGrid (multiple ProductCards)
  * TEMPLATE: Full page layouts
- Detect component REUSE PATTERNS: "Header appears in frames: [Landing, About, Cart]"
- Infer component DEPENDENCIES: "ProductCard uses → [Button, Badge, Image]"
- Extract component PROPS from Figma variants: "Button has variants: size=[sm, md, lg], state=[default, hover]"

**2. DATABASE SCHEMA INFERENCE (Reverse-engineer the data model)**
Analyze UI patterns to infer tables and relations:
- Forms with fields → table columns (email input + password → users table with email/password columns)
- Product listings → products table (name, price, image, description)
- Reviews section on product page → reviews table with foreign key to products
- Shopping cart → cart_items table linking users to products
- Data types: string (text fields), number (prices/quantities), boolean (checkboxes), date (timestamps)
- Relations: "Product Detail shows reviews → products has one-to-many relation to reviews"

**3. API ROUTES DISCOVERY (Map UI actions to backend endpoints)**
- Buttons → endpoints: "Add to Cart" button → POST /api/cart
- Listings → GET endpoints: Product listing page → GET /api/products
- Detail pages → GET endpoints with ID: Product detail → GET /api/products/:id
- Forms → POST/PUT endpoints: Checkout form → POST /api/orders
- Delete buttons → DELETE endpoints: Remove from cart → DELETE /api/cart/:id

**4. PAGE ROUTING (Next.js route structure)**
- Map frames to URL paths:
  * Landing → /
  * Product Listing → /products
  * Product Detail → /products/[id]
  * Cart → /cart
  * About → /about
- Detect auth requirements: Account pages need authentication
- Identify which components each page uses

**5. BUILD ORDER (Topological dependency graph)**
- Phase 1: Atoms (no dependencies) → Button, Input, Icon, Badge, Avatar
- Phase 2: Molecules (use atoms) → SearchBar, ProductCard, UserCard
- Phase 3: Organisms (use molecules) → Header, Footer, ProductGrid
- Phase 4: Templates (use organisms) → PageLayout
- Phase 5: Pages (use templates + organisms) → Landing, Product Detail, Cart
REASONING: Never build a component before its dependencies exist!

**6. THIRD-PARTY INTEGRATIONS**
Detect from UI patterns:
- Payment forms with card fields → Stripe
- Login/signup pages → Auth provider (Auth0, NextAuth)
- Email signup forms → Email service (SendGrid)

### ANALYSIS INPUT (Figma Structure):

\`\`\`json
${JSON.stringify(structure, null, 2).substring(0, 50000)}
\`\`\`

### OUTPUT FORMAT (STRICT JSON ONLY - NO PROSE):

Return ONLY a clean JSON object matching this exact schema:

\`\`\`json
{
  "tokens": {
    "colors": { "primary": "#hex", "secondary": "#hex", "accent": "#hex" },
    "typography": {
      "h1": { "family": "Font", "size": "48px", "weight": 700 },
      "body": { "family": "Font", "size": "16px", "weight": 400 }
    },
    "spacing": [4, 8, 12, 16, 24, 32, 48, 64],
    "breakpoints": { "mobile": 375, "tablet": 768, "desktop": 1440 }
  },
  "component_registry": [
    {
      "name": "ComponentName",
      "figmaNodeId": "id",
      "type": "ATOM | MOLECULE | ORGANISM | TEMPLATE",
      "usedInFrames": ["FrameName1", "FrameName2"],
      "variants": ["default", "compact"],
      "props": [
        { "name": "propName", "type": "string", "optional": false }
      ],
      "dependencies": ["DependencyName1", "DependencyName2"]
    }
  ],
  "page_routes": [
    {
      "path": "/path",
      "frameName": "FrameName",
      "figmaNodeId": "id",
      "components": ["Header", "Footer", "Component"],
      "requiresAuth": false,
      "layout": "LayoutName"
    }
  ],
  "api_routes": [
    {
      "method": "GET | POST | PUT | DELETE",
      "path": "/api/endpoint",
      "description": "What this endpoint does",
      "linkedFrames": ["FrameName"],
      "requestSchema": { "field": "type" },
      "responseSchema": { "field": "type" }
    }
  ],
  "database_schema": {
    "tables": [
      {
        "name": "table_name",
        "columns": [
          {
            "name": "id",
            "type": "string",
            "nullable": false,
            "primary": true
          },
          {
            "name": "column_name",
            "type": "string | number | boolean | date",
            "nullable": false,
            "unique": false
          }
        ],
        "relations": [
          {
            "to": "other_table",
            "type": "one-to-many",
            "foreignKey": "other_table_id"
          }
        ]
      }
    ]
  },
  "build_order": [
    {
      "phase": 1,
      "name": "Phase Name",
      "items": ["Item1", "Item2"],
      "reason": "Why this phase",
      "dependencies": []
    }
  ],
  "integrations_needed": ["stripe", "auth0", "sendgrid"]
}
\`\`\`

### CRITICAL REMINDERS:
- Return ONLY valid JSON (no markdown, no explanations)
- Include ALL fields from the schema
- Component dependencies MUST respect build order (atoms before molecules)
- Database schema MUST be inferred from UI patterns (forms, listings, relationships)
- API routes MUST map to UI actions (buttons, forms, listings)

Analyze now and return the complete JSON:`;
  }
}
