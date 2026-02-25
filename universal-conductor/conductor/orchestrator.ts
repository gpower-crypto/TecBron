/**
 * Orchestrator (Phase 2: Build Executive)
 * 
 * Manages the build execution using the Internal Plan (Phase 1 Output).
 * 
 * Responsibilities:
 * 1. Load internal_plan_{fileKey}.json
 * 2. Manage Build Registry (.build-registry-{fileKey}.json)
 * 3. Iterate through Flows in Build Order
 * 4. For each Frame in a Flow:
 *    - Fetch Deep Data (via Librarian)
 *    - Delegate to Engine to build page/components
 *    - Update Registry
 */

import * as fs from "fs";
import * as path from "path";
import { InternalPlan, Flow } from "./flow-mapper.js";
import { EngineAgent } from "../engine/agent.js";
import { FigmaCacheService } from "./auth/figma-cache-service.js";
import { logger, Logger } from "./utils/logger.js";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";

const FIGMA_API_BASE = "https://api.figma.com/v1";
const cacheService = new FigmaCacheService();

// In-memory cache for frame data (ephemeral, per-container)
const frameMemoryCache = new Map<string, { data: any; timestamp: number }>();
const MEMORY_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

interface ComponentMetadata {
    id: string; // Figma Node ID (source of truth)
    name: string;
    filePath: string;
    type: "PRIMITIVE" | "COMPONENT" | "EXPLICIT";
    dependencies?: string[]; // IDs of other components
    description?: string;
}

interface PageMetadata {
    id: string; // Figma Node ID (source of truth)
    name: string;
    filePath: string;
    route: string;
    componentsUsed: string[]; // IDs of components used
    flow: string; // Flow ID
}

interface BuildRegistry {
    completedFlows: string[];
    completedFrames: string[];
    failedFrames: string[];
    inProgress: { flow: string | null; frame: string | null };
    // The "Memory System Map" - strictly using IDs as keys
    components: Record<string, ComponentMetadata>;
    pages: Record<string, PageMetadata>;
    routes: { path: string; componentId: string; flow: string; status: "STUB" | "ACTIVE" }[];
}

// Resolve workspace root — mirrors QuickBuilder so full-pipeline output lands in the same dir
const WORKSPACES_DIR = process.env.WORKSPACES_DIR
    ? path.resolve(process.env.WORKSPACES_DIR)
    : path.resolve(process.cwd(), 'workspaces');

export class Orchestrator {
    private fileKey: string;
    private plan: InternalPlan;
    private outputDir: string;
    private registry: BuildRegistry;
    private registryPath: string;
    private agent: EngineAgent;
    private figmaAuthHeader: Record<string, string>;
    private projectId?: string;

    private onFileGenerated?: (file: { path: string; content: string }) => void;
    private signal?: AbortSignal;
    private logger?: Logger;

    // Mutex locks for parallel building
    private primitiveLocks: Map<string, Promise<void>> = new Map();
    private registryLock: Promise<void> = Promise.resolve();

    /**
     * @param fileKey          Figma file key
     * @param sessionId        Supabase project UUID → workspace folder (mirrors QuickBuilder)
     * @param figmaToken       User OAuth token; falls back to FIGMA_API_KEY env var
     * @param onFileGenerated  SSE callback — called for every file written (same as quick pipeline)
     * @param signal           AbortSignal — allows Stop button to cancel mid-build
     * @param logger           Session logger for tracking token usage and agent actions
     */
    constructor(
        fileKey: string,
        sessionId?: string,
        figmaToken?: string,
        onFileGenerated?: (file: { path: string; content: string }) => void,
        signal?: AbortSignal,
        logger?: Logger
    ) {
        this.fileKey = fileKey;
        this.projectId = sessionId; // sessionId is the Supabase project UUID
        this.logger = logger;

        // Load Internal Plan
        const planDir = path.resolve(process.cwd(), "output");
        const planPath = path.join(planDir, `internal_plan_${fileKey}.json`);
        if (!fs.existsSync(planPath)) {
            throw new Error(`Internal Plan not found at ${planPath}. Run 'conductor plan' first.`);
        }
        this.plan = JSON.parse(fs.readFileSync(planPath, "utf-8"));

        // Output directory — use workspaces/{sessionId} to mirror QuickBuilder
        if (sessionId) {
            this.outputDir = path.join(WORKSPACES_DIR, sessionId);
        } else {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
            this.outputDir = path.join(WORKSPACES_DIR, `figma-${timestamp}`);
        }
        this.registryPath = path.join(this.outputDir, `.build-registry-${fileKey}.json`);

        // Initialize Registry
        this.registry = this.loadRegistry();

        // Initialize Engine with projectId for session persistence
        this.agent = new EngineAgent(this.outputDir, this.projectId);

        // Figma auth: prefer OAuth token, fall back to Personal Access Token
        if (figmaToken) {
            this.figmaAuthHeader = { "Authorization": `Bearer ${figmaToken}` };
        } else {
            const pat = process.env.FIGMA_API_KEY || "";
            if (!pat) {
                throw new Error(
                    "No Figma credentials available. " +
                    "Connect Figma OAuth in Settings, or set FIGMA_API_KEY in .env."
                );
            }
            this.figmaAuthHeader = { "X-Figma-Token": pat };
        }

        // SSE file streaming callback — same pattern as QuickBuilder
        this.onFileGenerated = onFileGenerated;

        // Abort signal — same pattern as QuickBuilder (checked between major steps)
        this.signal = signal;
    }

    async execute() {
        logger.action("Phase 2: Build Orchestration");
        logger.info(`📂 Output Directory: ${this.outputDir}`);
        console.log(`Goals: ${this.plan.flows.length} flows, ${this.plan.buildOrder.length} phases`);

        // Phase 3: Foundation (Implicit first step)
        await this.ensureFoundation();

        // Abort check after potentially long foundation setup
        if (this.signal?.aborted) {
            throw new DOMException("Generation aborted by user", "AbortError");
        }

        // Phase 3.5: Setup Routing Shell
        await this.setupRouting();

        // Phase 4: Iterative Build Loop
        for (const flowId of this.plan.buildOrder) {
            // Check abort before each flow
            if (this.signal?.aborted) {
                throw new DOMException("Generation aborted by user", "AbortError");
            }

            const flow = this.plan.flows.find(f => f.id === flowId);
            if (!flow) continue;

            if (this.registry.completedFlows.includes(flowId)) {
                logger.info(`✨ Flow '${flow.name}' already complete.`);
                continue;
            }

            logger.info(`🚀 Starting Flow: ${flow.name} (Priority ${flow.buildPriority})`);

            // Build each frame in the flow
            for (let i = 0; i < flow.frames.length; i++) {
                // Check abort before each frame
                if (this.signal?.aborted) {
                    throw new DOMException("Generation aborted by user", "AbortError");
                }

                const frameName = flow.frames[i];
                const frameId = flow.frameIds[i];

                if (this.registry.completedFrames.includes(frameId)) {
                    console.log(`  ✓ Frame ${frameName} already built`);
                    continue;
                }

                try {
                    await this.buildFrame(flow, frameName, frameId);
                } catch (error) {
                    logger.error(`⚠️  Frame ${frameName} failed. Continuing with next frame...`);
                    // Frame is already marked as failed in buildFrame, continue with next frame
                }
            }

            // Mark flow as complete
            this.registry.completedFlows.push(flowId);
            await this.saveRegistry();
            logger.success(`✅ Flow '${flow.name}' completed!`);
        }

        logger.success("🏆 All flows built successfully!");

        // Final step: Wire all routes in App.tsx
        await this.wireRoutesInApp();

        await this.agent.close();
    }

    private async ensureFoundation() {
        if (this.registry.completedFlows.includes("foundation_setup")) {
            return;
        }

        logger.info("📦 Phase 3: Setting up Foundation...");

        // Path to the static base-project template
        const baseProjectPath = path.resolve(process.cwd(), "base-project");

        // Setup shared node_modules to avoid reinstalling for each build
        const sharedNodeModules = path.resolve(process.cwd(), ".shared-node-modules");
        const targetNodeModules = path.join(this.outputDir, "node_modules");

        try {
            // Copy all files from base-project to output directory
            logger.info("  Copying base project files...");
            this.copyDirectory(baseProjectPath, this.outputDir);

            const { execSync } = await import('child_process');

            // Setup shared node_modules after foundation files are created
            if (!fs.existsSync(sharedNodeModules)) {
                logger.info("  Installing dependencies in shared location (one-time setup)...");
                fs.mkdirSync(path.dirname(sharedNodeModules), { recursive: true });

                // Run npm install in output dir first, then move to shared location
                execSync('npm install', {
                    cwd: this.outputDir,
                    stdio: 'inherit'
                });

                // Move node_modules to shared location
                const currentNodeModules = path.join(this.outputDir, 'node_modules');
                if (fs.existsSync(currentNodeModules)) {
                    fs.renameSync(currentNodeModules, sharedNodeModules);
                }
            }

            // Create junction/symlink to shared node_modules
            // Use Node.js native fs.symlinkSync with 'junction' type (works on Windows without admin)
            try {
                if (fs.existsSync(targetNodeModules)) {
                    // Check if it's already a valid symlink/junction pointing to sharedNodeModules
                    try {
                        const linkTarget = fs.readlinkSync(targetNodeModules);
                        if (path.resolve(linkTarget) === path.resolve(sharedNodeModules)) {
                            logger.info("  ✓ node_modules junction already valid");
                        } else {
                            // Points to wrong target — remove and recreate
                            fs.rmSync(targetNodeModules, { recursive: true, force: true });
                        }
                    } catch {
                        // Not a symlink — regular directory, remove it
                        fs.rmSync(targetNodeModules, { recursive: true, force: true });
                    }
                }

                if (!fs.existsSync(targetNodeModules)) {
                    logger.info("  Linking to shared node_modules...");
                    fs.symlinkSync(sharedNodeModules, targetNodeModules, 'junction');
                    logger.info("  ✓ Junction created successfully");
                }
            } catch (junctionError: any) {
                logger.error(`  ⚠️ Junction creation failed: ${junctionError.message}`);
                // Fallback: copy node_modules (slower but works everywhere)
                logger.info("  Falling back to copying node_modules...");
                try {
                    this.copyDirectory(sharedNodeModules, targetNodeModules);
                    logger.info("  ✓ node_modules copied (fallback)");
                } catch (copyError: any) {
                    logger.error(`  ❌ node_modules copy also failed: ${copyError.message}`);
                    throw new Error(`Cannot setup node_modules: junction failed (${junctionError.message}), copy failed (${copyError.message})`);
                }
            }

            // Auto-detect and register ALL shadcn primitives from base-project template
            const uiDir = path.join(this.outputDir, "src", "components", "ui");
            if (fs.existsSync(uiDir)) {
                logger.info("  Auto-registering shadcn UI components...");
                const componentFiles = fs.readdirSync(uiDir).filter(f => f.endsWith('.tsx'));

                componentFiles.forEach(file => {
                    const name = file.replace('.tsx', '');
                    const capitalizedName = name.charAt(0).toUpperCase() + name.slice(1);
                    const id = `primitive:${name}`;

                    this.registry.components[id] = {
                        id,
                        name: capitalizedName,
                        filePath: `src/components/ui/${file}`,
                        type: "PRIMITIVE"
                    };
                });

                logger.info(`  ✅ Registered ${componentFiles.length} shadcn primitives from template`);
            }

            this.registry.completedFlows.push("foundation_setup");
            await this.saveRegistry();

            // Emit all base files to frontend immediately so file explorer and preview work from the start
            this.emitBaseFiles();

            logger.success("✅ Foundation ready (UI Primitives Installed & Registered)");
        } catch (error) {
            logger.error("Foundation setup failed", error);
            throw error;
        }
    }

    /**
     * Recursively copy a directory
     */
    private copyDirectory(src: string, dest: string) {
        // Create destination directory if it doesn't exist
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }

        const entries = fs.readdirSync(src, { withFileTypes: true });

        for (const entry of entries) {
            const srcPath = path.join(src, entry.name);
            const destPath = path.join(dest, entry.name);

            if (entry.isDirectory()) {
                this.copyDirectory(srcPath, destPath);
            } else {
                fs.copyFileSync(srcPath, destPath);
            }
        }
    }

    private async buildFrame(flow: Flow, frameName: string, frameId: string, retryCount: number = 0) {
        const maxRetries = 2;
        logger.info(`  🔨 Building Frame: ${frameName} (${frameId})${retryCount > 0 ? ` [Retry ${retryCount}/${maxRetries}]` : ''}`);

        // Clear from failed frames if this is a retry
        if (retryCount === 0 && this.registry.failedFrames.includes(frameId)) {
            this.registry.failedFrames = this.registry.failedFrames.filter(id => id !== frameId);
            logger.info(`     🔄 Removing ${frameId} from failed frames list (resuming)...`);
        }

        this.registry.inProgress = { flow: flow.id, frame: frameId };
        await this.saveRegistry();

        try {
            // 1. Fetch Deep Data (Librarian)
            const deepData = await this.fetchDeepNode(frameId);
            logger.info(`     Fetched deep data: ${(JSON.stringify(deepData).length / 1024).toFixed(1)}KB`);

            // 2. AGENTIC DEDUCTION (The "Brain" decided)
            const analysis = await this.deduceHierarchy(frameName, deepData);

            // 3. Build Foundational Primitives (if missing) - PARALLEL
            await Promise.all(
                analysis.requiredPrimitives.map(primitive => this.ensurePrimitive(primitive))
            );

            // 4. Build Reusable Components (composition layer) - PARALLEL
            await Promise.all(
                analysis.newComponents
                    .filter(component => !this.registry.components[component.id])
                    .map(component => this.buildComponent(component, deepData))
            );

            // 5. Build Final Page Assembly
            await this.buildPage(frameName, frameId, deepData, analysis, flow);

            this.registry.completedFrames.push(frameId);
            this.registry.inProgress = { flow: null, frame: null };
            await this.saveRegistry();

        } catch (error) {
            logger.error(`Failed to build frame ${frameName}`, error);

            // Retry logic
            if (retryCount < maxRetries) {
                logger.info(`     🔄 Retrying frame ${frameName}...`);
                return await this.buildFrame(flow, frameName, frameId, retryCount + 1);
            }

            // Mark as failed after all retries exhausted
            if (!this.registry.failedFrames.includes(frameId)) {
                this.registry.failedFrames.push(frameId);
            }
            this.registry.inProgress = { flow: null, frame: null };
            await this.saveRegistry();
            throw error;
        }
    }

    private async deduceHierarchy(frameName: string, deepData: any): Promise<{
        requiredPrimitives: string[];
        newComponents: { id: string; name: string; elements: string[] }[];
        suggestedLayout?: { name: string; id: string };
    }> {
        logger.info(`     [Deduction] Asking Engine to analyze hierarchy for ${frameName}...`);

        const existingComponentsList = Object.values(this.registry.components)
            .map(c => `- ${c.name} (ID: ${c.id})`)
            .join("\n");

        const summarizeNode = (node: any, depth = 0): any => {
            if (depth > 3 || !node) return node?.name || node?.type || null;
            const summary: any = { name: node.name, type: node.type };
            if (node.children?.length) {
                summary.children = node.children.slice(0, 20).map((c: any) => summarizeNode(c, depth + 1));
            }
            if (node.fills) summary.fills = node.fills;
            if (node.layoutMode) summary.layoutMode = node.layoutMode;
            return summary;
        };
        const summaryData = deepData?.nodes
            ? Object.fromEntries(Object.entries(deepData.nodes).map(([k, v]: any) => [k, summarizeNode(v?.document || v)]))
            : summarizeNode(deepData);

        const prompt = `
            Analyze this Figma design structure for '${frameName}'.
            Deduce the component hierarchy required.

            CONTEXT:
            - Stack: React + Vite + Tailwind + shadcn/ui
            - Existing in Registry:
            ${existingComponentsList || "(None)"}

            DESIGN STRUCTURE (summarized):
            ${JSON.stringify(summaryData, null, 2)}

            TASK:
            1. List needed shadcn/ui primitives.
            2. Identify any new reusable components to create.

            RETURN JSON ONLY:
            {
              "requiredPrimitives": ["button", "input"],
              "newComponents": [
                { "id": "deduced:form", "name": "LoginForm", "elements": ["input", "button"] }
              ]
            }
        `;

        const result = await this.agent.run(prompt, {
            fileKey: this.fileKey,
            registry: this.getRegistryForAgent(),
            onFileGenerated: this.onFileGenerated,
            signal: this.signal,
            logger: this.logger,
            recursionLimit: 50  // Analysis tasks need more iterations
        });

        if (!result) {
            logger.error("❌ Agent returned empty result during deduction (likely API Rate Limit)");
            return { requiredPrimitives: [], newComponents: [] };
        }

        try {
            // Try to extract JSON from markdown code blocks first
            const markdownMatch = result.match(/```json\s*([\s\S]*?)\s*```/);
            if (markdownMatch) {
                const parsed = JSON.parse(markdownMatch[1]);
                logger.success(`✅ Deduced ${parsed.newComponents?.length || 0} new components`);
                return parsed;
            }

            // Fallback to general JSON extraction
            const jsonMatch = result.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                logger.warn("⚠️ Could not parse JSON from deduction result. Using fallback.");
                logger.info(`   Response preview: ${result.substring(0, 200)}...`);
                return { requiredPrimitives: [], newComponents: [] };
            }

            const parsed = JSON.parse(jsonMatch[0]);
            logger.success(`✅ Deduced ${parsed.newComponents?.length || 0} new components`);
            return parsed;
        } catch (e: any) {
            logger.error("Deduction parse failed:", e.message);
            logger.info(`   Response preview: ${result.substring(0, 200)}...`);
            return { requiredPrimitives: [], newComponents: [] };
        }
    }

    private async ensurePrimitive(name: string) {
        const id = `primitive:${name.toLowerCase()}`;

        // Check if already installed
        if (this.registry.components[id]) return;

        // Check if another parallel task is already installing this primitive
        const existingLock = this.primitiveLocks.get(id);
        if (existingLock) {
            // Wait for the existing installation to complete
            await existingLock;
            return;
        }

        // Create installation promise and register lock
        const installPromise = (async () => {
            try {
                // Double-check after acquiring lock
                if (this.registry.components[id]) return;

                logger.info(`     [Primitive] Installing ${name}...`);
                await this.agent.run(`Install shadcn component: ${name}`, {
                    tools: ["install_shadcn_component"],
                    registry: this.getRegistryForAgent(),
                    onFileGenerated: this.onFileGenerated,
                    signal: this.signal,
                    logger: this.logger,
                    recursionLimit: 20  // Primitive install is simple, needs fewer iterations
                });

                this.registry.components[id] = {
                    id,
                    name,
                    filePath: `src/components/ui/${name.toLowerCase()}.tsx`,
                    type: "PRIMITIVE"
                };
                await this.saveRegistry();
            } finally {
                // Clean up lock after installation completes
                this.primitiveLocks.delete(id);
            }
        })();

        this.primitiveLocks.set(id, installPromise);
        await installPromise;
    }

    private async buildComponent(spec: any, frameData: any) {
        logger.info(`     [Component] Building ${spec.name}...`);

        const prompt = `
            Build the reusable component '${spec.name}' (ID: ${spec.id}).
            It uses: ${spec.elements.join(", ")}.

            COMPONENT SPEC:
            ${JSON.stringify(spec, null, 2)}

            FULL FIGMA DESIGN CONTEXT:
            ${JSON.stringify(frameData, null, 2)}

            INSTRUCTIONS:
            1. Create src/components/${spec.name}.tsx
            2. Match the Figma design exactly - use the layout IDs to reference globalVars.styles for spacing, colors, typography.
            3. Extract exact colors from fills (e.g., "white" -> "#FFFFFF", "fill_J6TKYL" -> image reference).
            4. Match exact padding, gaps, and sizing from layout objects.
            5. Call finish_task with metadata when done.
        `;

        await this.agent.run(prompt, {
            fileKey: this.fileKey,
            registry: this.getRegistryForAgent(),
            onFileGenerated: this.onFileGenerated,
            signal: this.signal,
            logger: this.logger,
            recursionLimit: 30  // Component building - moderate complexity
        });

        // Registry update will eventually be driven by finish_task result.
        // For now, we manually update to keep progress moving.
        this.registry.components[spec.id] = {
            id: spec.id,
            name: spec.name,
            filePath: `src/components/${spec.name}.tsx`,
            type: "COMPONENT"
        };
        await this.saveRegistry();
    }

    private async buildPage(frameName: string, frameId: string, deepData: any, analysis: any, flow: Flow) {
        logger.info(`     [Page] Assembling ${frameName}...`);

        const componentImports = analysis.newComponents
            .map((c: any) => `import ${c.name} from '../components/${c.name}';`)
            .join('\n');
        const componentList = analysis.newComponents
            .map((c: any) => `- <${c.name} /> (from src/components/${c.name}.tsx)`)
            .join('\n');

        const prompt = `
            Assemble the COMPLETE page '${frameName}' (ID: ${frameId}).
            Flow: ${flow.name}.

            FIGMA DESIGN DATA (Complete Node Hierarchy):
            ${JSON.stringify(deepData, null, 2)}

            GLOBAL STYLES REFERENCE:
            The design data above uses style IDs (e.g., "layout_5E1NKS", "white", "fill_J6TKYL").
            These IDs reference the globalVars.styles object included in the design data.

            COMPONENT ANALYSIS:
            Required shadcn/ui primitives: ${analysis.requiredPrimitives.join(", ")}
            Custom components already built (YOU MUST IMPORT AND RENDER ALL OF THESE):
${componentList || "            (None)"}

            REQUIRED IMPORTS FOR CUSTOM COMPONENTS:
${componentImports || "            // No custom components"}

            INSTRUCTIONS:
            1. Create src/pages/${frameName}.tsx with export default
            2. IMPORT AND RENDER EVERY custom component listed above — do NOT skip any
            3. Match the Figma layout EXACTLY:
               - Use layout objects for flexbox (mode: "row"/"column", gap, padding, alignItems, justifyContent)
               - Extract colors from fills (style IDs → hex codes in globalVars.styles)
               - Match dimensions, sizing behavior (fixed/hug/fill)
               - Use the exact component hierarchy from the children array
               - Handle image fills by referencing imageRef
            4. Make the page fully responsive (use sm:, md:, lg: Tailwind breakpoints)
            5. All interactive elements must have hover/focus states
            6. Apply Tailwind classes that match the Figma spacing, colors, and layout
            7. Call finish_task with metadata when done

            CRITICAL: The page must render ALL sections visible in the design — header, hero, content sections, footer etc. Do NOT create a page that only shows one section.
        `;

        await this.agent.run(prompt, {
            fileKey: this.fileKey,
            registry: this.getRegistryForAgent(),
            onFileGenerated: this.onFileGenerated,
            signal: this.signal,
            logger: this.logger,
            recursionLimit: 35  // Page assembly - higher complexity than components
        });

        const routePath = `/${frameName.toLowerCase().replace(/\s+/g, '-')}`;
        this.registry.pages[frameId] = {
            id: frameId,
            name: frameName,
            filePath: `src/pages/${frameName}.tsx`,
            route: routePath,
            componentsUsed: analysis.newComponents.map((c: any) => c.id),
            flow: flow.id
        };

        if (!this.registry.routes.find(r => r.path === routePath)) {
            this.registry.routes.push({
                path: routePath,
                componentId: frameId,
                flow: flow.id,
                status: "ACTIVE"
            });
            await this.updateRouting(frameName, frameId, routePath);
        }
        await this.saveRegistry();
    }

    /**
     * Librarian Role: Fetch unlimited depth data for specific node
     * Database-only cache: in-memory (ephemeral) + database (persistent, 24h TTL)
     */
    private async fetchDeepNode(nodeId: string): Promise<any> {
        const cacheKey = `${this.projectId || 'default'}-${this.fileKey}-${nodeId}`;

        // Check in-memory cache first (fastest)
        const memCached = frameMemoryCache.get(cacheKey);
        if (memCached && Date.now() - memCached.timestamp < MEMORY_CACHE_TTL) {
            logger.info(`     Frame cache hit (memory): ${nodeId}`);
            return memCached.data;
        }

        // Check database cache
        if (this.projectId) {
            const cached = await cacheService.get(this.projectId, this.fileKey, 'frame', nodeId);
            if (cached) {
                logger.info(`     Frame cache hit (database): ${nodeId}`);
                // Store in memory for subsequent requests
                frameMemoryCache.set(cacheKey, { data: cached, timestamp: Date.now() });
                return cached;
            }
        }

        // Fetch from Figma API
        logger.info(`     Fetching frame from Figma API: ${nodeId}`);
        const response = await fetch(`${FIGMA_API_BASE}/files/${this.fileKey}/nodes?ids=${nodeId}`, {
            headers: this.figmaAuthHeader
        });

        if (!response.ok) {
            throw new Error(`Figma API error: ${response.statusText}`);
        }

        const data = await response.json();
        // Simplify using existing extractors
        const simplified = simplifyRawFigmaObject(data, allExtractors);

        // Cache to database (persistent, 24h TTL)
        if (this.projectId) {
            cacheService.set(this.projectId, this.fileKey, 'frame', simplified, nodeId)
                .catch(err => logger.warn(`Failed to cache frame to database: ${err.message}`));
        }

        // Cache to memory (ephemeral, 5min TTL)
        frameMemoryCache.set(cacheKey, { data: simplified, timestamp: Date.now() });

        return simplified;
    }

    /**
     * Format all generated workspace files for Sandpack in-browser preview.
     * Identical logic to QuickBuilder.formatForSandpack() — reads disk → builds { [path]: { code } } map.
     * Called by unified-pipeline after execute() so the complete SSE event carries sandpackFiles.
     */
    public getOutputDir(): string {
        return this.outputDir;
    }

    public getSandpackFiles(): Record<string, { code: string; hidden?: boolean }> {
        const files: Record<string, { code: string; hidden?: boolean }> = {};

        // Config files at the workspace root
        const configFiles = [
            { diskPath: "package.json",          sandpackPath: "/package.json" },
            { diskPath: "index.html",            sandpackPath: "/index.html" },
            { diskPath: "vite.config.ts",        sandpackPath: "/vite.config.ts",        hidden: true },
            { diskPath: "tsconfig.json",         sandpackPath: "/tsconfig.json",         hidden: true },
            { diskPath: "tsconfig.node.json",    sandpackPath: "/tsconfig.node.json",    hidden: true },
            { diskPath: "tsconfig.app.json",     sandpackPath: "/tsconfig.app.json",     hidden: true },
            { diskPath: "tailwind.config.js",    sandpackPath: "/tailwind.config.js",    hidden: true },
            { diskPath: "postcss.config.js",     sandpackPath: "/postcss.config.js",     hidden: true }
        ];

        for (const config of configFiles) {
            const filePath = path.join(this.outputDir, config.diskPath);
            if (fs.existsSync(filePath)) {
                files[config.sandpackPath] = {
                    code: fs.readFileSync(filePath, "utf-8"),
                    hidden: config.hidden
                };
            }
        }

        // All src/ files
        const srcDir = path.join(this.outputDir, "src");
        if (fs.existsSync(srcDir)) {
            this.addDirectoryToSandpack(srcDir, "/src", files);
        }

        return files;
    }

    private addDirectoryToSandpack(
        dir: string,
        sandpackPath: string,
        files: Record<string, { code: string; hidden?: boolean }>
    ): void {
        const webExtensions = [".ts", ".tsx", ".js", ".jsx", ".css", ".json", ".svg", ".html"];

        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const fullPath = path.join(dir, entry.name);
            const entryPath = `${sandpackPath}/${entry.name}`;

            if (entry.isDirectory()) {
                this.addDirectoryToSandpack(fullPath, entryPath, files);
            } else if (entry.isFile() && webExtensions.includes(path.extname(entry.name).toLowerCase())) {
                const isHidden = entry.name.startsWith(".") ||
                    entryPath.includes("/lib/") ||
                    entryPath.includes("/components/ui/");

                files[entryPath] = {
                    code: fs.readFileSync(fullPath, "utf-8"),
                    hidden: isHidden
                };
            }
        }
    }

    /**
     * Emit all base files immediately after foundation setup.
     * This populates the frontend file explorer and enables preview to work from the start.
     * Includes config files, base src/ files, and pre-installed ui/lib/hooks folders.
     */
    private emitBaseFiles() {
        if (!this.onFileGenerated) return; // No callback registered, skip

        logger.info("📤 Emitting base files to frontend...");

        const webExtensions = [".ts", ".tsx", ".js", ".jsx", ".css", ".json", ".svg", ".html"];

        // Only emit user-visible config files (not package.json, vite.config, etc.)
        const configFiles = [
            { diskPath: "tailwind.config.js", sandpackPath: "/tailwind.config.js" },
            { diskPath: "postcss.config.js",  sandpackPath: "/postcss.config.js" }
        ];

        for (const { diskPath, sandpackPath } of configFiles) {
            const fullPath = path.join(this.outputDir, diskPath);
            if (fs.existsSync(fullPath)) {
                this.onFileGenerated({
                    path: sandpackPath,
                    content: fs.readFileSync(fullPath, "utf-8")
                });
            }
        }

        // Recursively emit all src/ files (including ui/, lib/, hooks/ folders)
        const emitDirectory = (dir: string, sandpackPath: string) => {
            if (!fs.existsSync(dir)) return;

            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const fullPath = path.join(dir, entry.name);
                const entryPath = `${sandpackPath}/${entry.name}`;

                if (entry.isDirectory()) {
                    emitDirectory(fullPath, entryPath);
                } else if (entry.isFile() && webExtensions.includes(path.extname(entry.name).toLowerCase())) {
                    this.onFileGenerated({
                        path: entryPath,
                        content: fs.readFileSync(fullPath, "utf-8")
                    });
                }
            }
        };

        const srcDir = path.join(this.outputDir, "src");
        if (fs.existsSync(srcDir)) {
            emitDirectory(srcDir, "/src");
        }

        logger.info(`📤 Emitted base files (file explorer now populated)`);
    }

    private loadRegistry(): BuildRegistry {
        // Try filesystem first (fastest)
        if (fs.existsSync(this.registryPath)) {
            return JSON.parse(fs.readFileSync(this.registryPath, "utf-8"));
        }

        // TODO: Make loadRegistry async and fetch from database as fallback
        // For now, return empty registry if file doesn't exist
        return {
            completedFlows: [],
            completedFrames: [],
            failedFrames: [],
            inProgress: { flow: null, frame: null },
            components: {},
            pages: {},
            routes: []
        };
    }

    private async saveRegistry() {
        // Queue saves through a promise chain to prevent concurrent writes
        this.registryLock = this.registryLock.then(async () => {
            // Save to filesystem (existing)
            fs.writeFileSync(this.registryPath, JSON.stringify(this.registry, null, 2));

            // Sync to database for persistence (use Supabase directly — no auth header needed)
            if (this.projectId) {
                try {
                    const { supabase: sb } = await import('./auth/supabase.js');
                    const newStatus = this.registry.completedFlows.length === (this.plan?.flows.length || 0)
                        ? 'complete'
                        : 'generating';
                    const { error: dbErr } = await sb
                        .from('projects')
                        .update({ status: newStatus })
                        .eq('id', this.projectId);

                    if (dbErr) {
                        console.error(`Failed to sync registry to database: ${dbErr.message}`);
                    }
                } catch (err) {
                    console.error('Error syncing registry to database:', err);
                }
            }
        });

        await this.registryLock;
    }

    /**
     * Convert registry to array of component names for agent context.
     * Agent's system prompt expects "Bricks in the Bucket" to list existing components.
     */
    private getRegistryForAgent(): string[] {
        return Object.values(this.registry.components).map(c => c.name);
    }

    private async setupRouting() {
        if (this.registry.completedFlows.includes("routing_setup")) return;

        logger.info("🔗 Phase 3.5: Setting up Routing Shell...");
        await this.agent.run(`
            Create 'src/App.tsx' with an initial React Router shell.
            - Import { Routes, Route } from 'react-router-dom' (do NOT import BrowserRouter — main.tsx already wraps the app in one).
            - Create a placeholder Home route at '/'.
            - Export App as default.
        `, {
            fileKey: this.fileKey,
            registry: this.getRegistryForAgent(),
            onFileGenerated: this.onFileGenerated,
            signal: this.signal,
            logger: this.logger
        });

        this.registry.completedFlows.push("routing_setup");
        await this.saveRegistry();
    }

    private async updateRouting(frameName: string, frameId: string, routePath: string) {
        logger.info(`     [Routing] Injecting route for ${frameName} (${routePath})...`);

        await this.agent.run(`
            Update 'src/App.tsx' to include a new route:
            1. Import '${frameName}Page' from './pages/${frameName}'.
            2. Add <Route path="${routePath}" element={<${frameName}Page />} /> inside <Routes>.
        `, {
            fileKey: this.fileKey,
            registry: this.getRegistryForAgent(),
            onFileGenerated: this.onFileGenerated,
            signal: this.signal,
            logger: this.logger
        });
    }

    /**
     * Wire all routes into App.tsx after build completion
     */
    private async wireRoutesInApp() {
        logger.info("🔗 Wiring all routes in App.tsx...");

        const pages = Object.values(this.registry.pages);
        if (pages.length === 0) {
            logger.warn("⚠️ No pages to wire");
            return;
        }

        // Generate import statements
        const imports = pages
            .map(p => {
                const componentName = p.name.replace(/[^a-zA-Z0-9]/g, '');
                const fileName = p.name.replace(/[^a-zA-Z0-9]/g, ' ').trim().replace(/ /g, ' ');
                return `import ${componentName} from './pages/${fileName}';`;
            })
            .join('\n');

        // Generate route elements
        const routes = pages
            .map(p => {
                const componentName = p.name.replace(/[^a-zA-Z0-9]/g, '');
                return `        <Route path="${p.route}" element={<${componentName} />} />`;
            })
            .join('\n');

        // First page becomes the default "/" route (no hardcoded name assumption)
        const firstPage = pages[0];
        const defaultComponent = firstPage.name.replace(/[^a-zA-Z0-9]/g, '');
        const defaultRoute = `        <Route path="/" element={<${defaultComponent} />} />`;

        // Generate App.tsx — NO BrowserRouter here; main.tsx already wraps the app in one
        const appContent = `import React from "react";
import { Routes, Route } from "react-router-dom";
${imports}

const App = () => {
  return (
    <Routes>
${defaultRoute}
${routes}
    </Routes>
  );
};

export default App;
`;

        // Write App.tsx
        const appPath = path.join(this.outputDir, 'src/App.tsx');
        fs.writeFileSync(appPath, appContent);

        // Emit to SSE stream so frontend code panel updates (same as write_file tool does for agent calls).
        // Use leading slash to match the format write_file tool emits: '/src/App.tsx'
        this.onFileGenerated?.({ path: '/src/App.tsx', content: appContent });

        logger.success(`✅ Wired ${pages.length} routes in App.tsx`);
    }
}
