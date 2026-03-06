/**
 * Orchestrator (Optimized 2-Pass Architecture)
 *
 * Pass 1 — Global Planning (1 LLM call total):
 *   Analyzes the summarized skeleton for ALL frames to identify:
 *   - Which shadcn/ui primitives are needed globally
 *   - Which components are shared across frames
 *   Then installs all primitives programmatically (no LLM needed).
 *
 * Pass 2 — Frame Build (1 LLM call per frame):
 *   Single agent call per frame with full Figma context.
 *   Agent creates page + any components it decides to extract — in one shot.
 *
 * Post-processing (0 LLM calls, programmatic):
 *   wireRoutesInApp() writes App.tsx from the registry.
 *
 * Call count vs old architecture:
 *   Old: 1 (flow map) + 1 (routing LLM) + N_frames * (1 deduction + C_comps + P_primitives + 1 page + 1 route) ≈ 30-40+ calls
 *   New: 1 (flow map) + 1 (global plan) + N_frames * 1 (build) ≈ 7-8 calls for a 5-frame app
 */

import * as fs from "fs";
import * as path from "path";
import { InternalPlan, Flow } from "./flow-mapper.js";
import { EngineAgent } from "../engine/agent.js";
import { FigmaCacheService } from "./auth/figma-cache-service.js";
import { logger, Logger } from "./utils/logger.js";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";
import { modelManager } from "./model-manager.js";
import { JourneyTracker, Journey } from "./utils/journey-tracker.js";

const FIGMA_API_BASE = "https://api.figma.com/v1";
const cacheService = new FigmaCacheService();

// In-memory cache for frame data (ephemeral, per-container)
const frameMemoryCache = new Map<string, { data: any; timestamp: number }>();
const MEMORY_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

interface ComponentMetadata {
    id: string;
    name: string;
    filePath: string;
    type: "PRIMITIVE" | "COMPONENT" | "EXPLICIT";
    dependencies?: string[];
    description?: string;
}

interface PageMetadata {
    id: string;
    name: string;
    filePath: string;
    route: string;
    componentsUsed: string[];
    flow: string;
}

interface BuildRegistry {
    completedFlows: string[];
    completedFrames: string[];
    failedFrames: string[];
    inProgress: { flow: string | null; frame: string | null };
    components: Record<string, ComponentMetadata>;
    pages: Record<string, PageMetadata>;
    routes: { path: string; componentId: string; flow: string; status: "STUB" | "ACTIVE" }[];
}

interface GlobalPlan {
    requiredPrimitives: string[];
    sharedComponents: Array<{
        name: string;
        description: string;
        usedInFrames: string[];
    }>;
}

// Resolve workspace root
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
    private costTracker?: any; // Cost tracker for usage-based billing
    private journeyTracker: JourneyTracker;

    private registryLock: Promise<void> = Promise.resolve();

    constructor(
        fileKey: string,
        sessionId?: string,
        figmaToken?: string,
        onFileGenerated?: (file: { path: string; content: string }) => void,
        signal?: AbortSignal,
        logger?: Logger,
        costTracker?: any
    ) {
        this.fileKey = fileKey;
        this.projectId = sessionId;
        this.logger = logger;
        this.costTracker = costTracker;
        this.journeyTracker = new JourneyTracker();

        // Load Internal Plan
        const planDir = path.resolve(process.cwd(), "output");
        const planPath = path.join(planDir, `internal_plan_${fileKey}.json`);
        if (!fs.existsSync(planPath)) {
            throw new Error(`Internal Plan not found at ${planPath}. Run 'conductor plan' first.`);
        }
        this.plan = JSON.parse(fs.readFileSync(planPath, "utf-8"));

        // Output directory
        if (sessionId) {
            this.outputDir = path.join(WORKSPACES_DIR, sessionId);
        } else {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
            this.outputDir = path.join(WORKSPACES_DIR, `figma-${timestamp}`);
        }
        this.registryPath = path.join(this.outputDir, `.build-registry-${fileKey}.json`);

        this.registry = this.loadRegistry();
        this.agent = new EngineAgent(this.outputDir, this.projectId);

        if (!figmaToken) {
            throw new Error(
                "No Figma OAuth token provided. " +
                "Please connect your Figma account in Settings to import designs."
            );
        }
        this.figmaAuthHeader = { "Authorization": `Bearer ${figmaToken}` };

        this.onFileGenerated = onFileGenerated;
        this.signal = signal;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Main execute() — 2-pass optimized pipeline
    // ─────────────────────────────────────────────────────────────────────────
    async execute() {
        logger.action("Phase 2: Build Orchestration (Optimized 2-Pass)");
        logger.info(`Output Directory: ${this.outputDir}`);
        logger.info(`Goals: ${this.plan.flows.length} flows, ${this.plan.buildOrder.length} phases`);

        // ── Pass 0: Foundation (programmatic, no LLM) ──────────────────────
        await this.ensureFoundation();

        if (this.signal?.aborted) throw new DOMException("Generation aborted by user", "AbortError");

        // ── Pass 1: Global Planning (1 LLM call for all frames) ───────────
        const globalPlan = await this.planGlobally();

        if (this.signal?.aborted) throw new DOMException("Generation aborted by user", "AbortError");

        // ── Pass 1b: Install all primitives programmatically (0 LLM calls) ─
        await this.installPrimitivesDirectly(globalPlan.requiredPrimitives);

        if (this.signal?.aborted) throw new DOMException("Generation aborted by user", "AbortError");

        // ── Pass 2: Build each frame (1 LLM call per frame) ───────────────
        for (const flowId of this.plan.buildOrder) {
            if (this.signal?.aborted) throw new DOMException("Generation aborted by user", "AbortError");

            const flow = this.plan.flows.find(f => f.id === flowId);
            if (!flow) continue;

            if (this.registry.completedFlows.includes(flowId)) {
                logger.info(`Flow '${flow.name}' already complete.`);
                continue;
            }

            logger.info(`Starting Flow: ${flow.name} (Priority ${flow.buildPriority})`);

            for (let i = 0; i < flow.frames.length; i++) {
                if (this.signal?.aborted) throw new DOMException("Generation aborted by user", "AbortError");

                const frameName = flow.frames[i];
                const frameId = flow.frameIds[i];

                if (this.registry.completedFrames.includes(frameId)) {
                    logger.info(`  ✓ Frame ${frameName} already built`);
                    continue;
                }

                // Determine frame type from classifications
                const classification = this.plan.frameClassifications?.find(fc => fc.frameId === frameId);
                const frameType = classification?.type || 'PAGE'; // Default to PAGE if not classified

                try {
                    await this.buildFrameInOneShot(flow, frameName, frameId, frameType, globalPlan.sharedComponents);
                } catch (error) {
                    logger.error(`Frame ${frameName} failed. Continuing with next frame...`);
                }
            }

            this.registry.completedFlows.push(flowId);
            await this.saveRegistry();
            logger.success(`Flow '${flow.name}' completed!`);
        }

        logger.success("All flows built!");

        // ── Post-processing: Wire routes (programmatic, 0 LLM calls) ──────
        await this.wireRoutesInApp();

        await this.agent.close();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Pass 1: Global Planning — 1 LLM call for ALL frames
    // ─────────────────────────────────────────────────────────────────────────
    private async planGlobally(): Promise<GlobalPlan> {
        // Skip if already planned
        if (this.registry.completedFlows.includes("global_plan")) {
            const cachedPlan = this.registry.components['_global_plan_cache'];
            if (cachedPlan?.description) {
                try {
                    return JSON.parse(cachedPlan.description);
                } catch { /* fall through to re-plan */ }
            }
        }

        logger.info("Pass 1: Global Planning (1 LLM call for all frames)...");

        // Build a compact summary of ALL frames using the plan's existing flow/frame data
        const frameSummaries = this.plan.flows.flatMap(flow =>
            flow.frames.map((name, i) => ({
                name,
                id: flow.frameIds[i],
                flow: flow.name
            }))
        );

        const existingPrimitives = Object.values(this.registry.components)
            .filter(c => c.type === 'PRIMITIVE')
            .map(c => c.name.toLowerCase());

        const sharedComponentDetection = (this.plan.explicitComponents ?? [])
            .map(c => `- ${c.name} (used in ${c.usedInFrames} frames)`)
            .join('\n');

        const prompt = `You are planning a React app built from Figma frames.

FRAMES TO BUILD:
${frameSummaries.map(f => `- "${f.name}" (flow: ${f.flow})`).join('\n')}

ALREADY INSTALLED SHADCN PRIMITIVES:
${existingPrimitives.length > 0 ? existingPrimitives.join(', ') : '(none yet)'}

DETECTED REUSABLE COMPONENTS (appear in multiple frames):
${sharedComponentDetection || '(none detected)'}

YOUR TASK:
1. List ALL shadcn/ui primitives needed across ALL frames (only ones NOT already installed above)
2. Identify shared components that should be built ONCE and reused across pages

RETURN VALID JSON ONLY (no markdown, no explanation):
{
  "requiredPrimitives": ["card", "badge", "dialog"],
  "sharedComponents": [
    {
      "name": "Header",
      "description": "Top navigation bar with logo and nav links, used on all pages",
      "usedInFrames": ["Home", "About", "Contact"]
    }
  ]
}`;

        try {
            const model = modelManager.createInstance(0.2);
            const response = await model.invoke([{ role: 'user', content: prompt }]);
            const text = typeof response.content === 'string'
                ? response.content
                : (response.content as any[])[0]?.text ?? '';

            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const plan: GlobalPlan = JSON.parse(jsonMatch[0]);

                // Cache in registry so we don't re-plan on resume
                this.registry.components['_global_plan_cache'] = {
                    id: '_global_plan_cache',
                    name: '_plan',
                    filePath: '',
                    type: 'EXPLICIT',
                    description: JSON.stringify(plan)
                };
                this.registry.completedFlows.push("global_plan");
                await this.saveRegistry();

                logger.success(`Global plan: ${plan.requiredPrimitives.length} primitives, ${plan.sharedComponents.length} shared components`);
                return plan;
            }
        } catch (err: any) {
            logger.warn(`Global planning failed: ${err.message} — proceeding with empty plan`);
        }

        return { requiredPrimitives: [], sharedComponents: [] };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Pass 1b: Install primitives directly via CLI (0 LLM calls)
    // ─────────────────────────────────────────────────────────────────────────
    private async installPrimitivesDirectly(primitives: string[]) {
        const { execSync } = await import('child_process');

        const toInstall = primitives.filter(name => {
            const id = `primitive:${name.toLowerCase()}`;
            return !this.registry.components[id];
        });

        if (toInstall.length === 0) {
            logger.info("All required primitives already installed");
            return;
        }

        logger.info(`Installing ${toInstall.length} shadcn primitives programmatically...`);

        for (const name of toInstall) {
            const id = `primitive:${name.toLowerCase()}`;
            const filePath = path.join(this.outputDir, 'src', 'components', 'ui', `${name.toLowerCase()}.tsx`);

            // Check if file already exists on disk (from a previous partial run)
            if (fs.existsSync(filePath)) {
                logger.info(`  ✓ ${name} already on disk, registering...`);
                this.registry.components[id] = {
                    id,
                    name,
                    filePath: `src/components/ui/${name.toLowerCase()}.tsx`,
                    type: "PRIMITIVE"
                };
                continue;
            }

            try {
                logger.info(`  Installing ${name}...`);
                execSync(`npx shadcn-ui@latest add ${name} -y`, {
                    cwd: this.outputDir,
                    stdio: 'pipe',
                    timeout: 30_000
                });

                this.registry.components[id] = {
                    id,
                    name,
                    filePath: `src/components/ui/${name.toLowerCase()}.tsx`,
                    type: "PRIMITIVE"
                };

                // Emit the new file to frontend
                if (this.onFileGenerated && fs.existsSync(filePath)) {
                    this.onFileGenerated({
                        path: `/src/components/ui/${name.toLowerCase()}.tsx`,
                        content: fs.readFileSync(filePath, 'utf-8')
                    });
                }

                logger.success(`  Installed ${name}`);
            } catch (err: any) {
                logger.warn(`  Could not install ${name}: ${err.message}`);
            }
        }

        await this.saveRegistry();
        logger.success(`Primitives installed (${toInstall.length} components)`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Pass 2: Build Frame In One Shot — 1 LLM call per frame
    // The agent gets full context and decides the file structure itself.
    // ─────────────────────────────────────────────────────────────────────────
    private async buildFrameInOneShot(
        flow: Flow,
        frameName: string,
        frameId: string,
        frameType: import('./flow-mapper.js').FrameType,
        sharedComponents: GlobalPlan['sharedComponents'],
        retryCount = 0
    ) {
        const maxRetries = 2;
        const typeLabel = frameType === 'PAGE' ? 'Page' : frameType === 'LAYOUT_COMPONENT' ? 'Layout' : 'Section';
        logger.info(`  Building ${typeLabel}: ${frameName}${retryCount > 0 ? ` [Retry ${retryCount}/${maxRetries}]` : ''}`);

        this.registry.inProgress = { flow: flow.id, frame: frameId };
        await this.saveRegistry();

        try {
            // Fetch full Figma data for this frame
            const deepData = await this.fetchDeepNode(frameId);
            logger.info(`     Fetched: ${(JSON.stringify(deepData).length / 1024).toFixed(1)}KB`);

            // Extract imageRefs and fetch actual image URLs from Figma
            const imageRefs = this.extractImageRefs(deepData);
            if (imageRefs.length > 0) {
                logger.info(`     Found ${imageRefs.length} image(s) in frame - fetching URLs...`);
                const imageUrls = await this.fetchImageUrls();
                this.replaceImageRefs(deepData, imageUrls);
                logger.info(`     Replaced imageRefs with actual URLs`);
            }

            // Build available component context
            const installedPrimitives = Object.values(this.registry.components)
                .filter(c => c.type === 'PRIMITIVE')
                .map(c => c.name.toLowerCase())
                .join(', ');

            const builtComponents = Object.values(this.registry.components)
                .filter(c => c.type === 'COMPONENT' || c.type === 'EXPLICIT')
                .filter(c => !c.id.startsWith('_'))
                .map(c => `- ${c.name} (import from '${c.filePath.replace(/^src\//, '../').replace(/\.tsx$/, '')}')`)
                .join('\n');

            const sharedComponentContext = sharedComponents.length > 0
                ? `SHARED COMPONENTS (build these in src/components/ so all pages can reuse them):\n` +
                  sharedComponents
                      .map(c => `- ${c.name}: ${c.description} (used in: ${c.usedInFrames.join(', ')})`)
                      .join('\n')
                : '';

            // Generate different prompts based on frame type
            let prompt: string;

            if (frameType === 'LAYOUT_COMPONENT') {
                // Layout components (Header, Footer, Nav) - build as reusable components
                prompt = `Build a REUSABLE React component for the "${frameName}" layout element.

AVAILABLE SHADCN PRIMITIVES (already installed — use freely):
${installedPrimitives || 'button, input, card, badge, label, separator'}

ALREADY BUILT COMPONENTS (import and reuse — do NOT rebuild):
${builtComponents || '(none yet)'}

${sharedComponentContext}

FIGMA DESIGN DATA (complete node hierarchy with styles):
${JSON.stringify(deepData, null, 2)}

INSTRUCTIONS:
1. Analyze the Figma design data above — understand layout, colors, typography, images
2. Create ONLY: src/components/${frameName}.tsx (a reusable component, NOT a page)
3. This is a layout component (${frameName}) that will be imported by pages
4. Make it accept any necessary props for flexibility (e.g., navigation links, user data)
5. Match the Figma design faithfully:
   - Layout: use flexbox (flex, flex-col, gap-*) matching the Figma layout modes
   - Colors: extract hex values from fills in globalVars.styles
   - Spacing: use Tailwind classes matching the layout dimensions/padding/gaps
   - Typography: match font sizes, weights, and colors
   - Images: use the imageUrl field from IMAGE fills in the Figma data (these are the actual design images)
6. Make it fully RESPONSIVE (sm:, md:, lg: breakpoints)
7. All buttons/links need hover/focus states (transition-colors, hover:bg-*)
8. Use lucide-react icons where appropriate
9. Export as default

CRITICAL RULES:
- This is a COMPONENT, not a page - do NOT create a route for it
- Make it reusable and flexible with props
- Write the file using write_file tool, then call finish_task`;

            } else if (frameType === 'SECTION') {
                // Sections - build as components within a page
                prompt = `Build a React component for the "${frameName}" section.

AVAILABLE SHADCN PRIMITIVES (already installed — use freely):
${installedPrimitives || 'button, input, card, badge, label, separator'}

ALREADY BUILT COMPONENTS (import and reuse — do NOT rebuild):
${builtComponents || '(none yet)'}

${sharedComponentContext}

FIGMA DESIGN DATA (complete node hierarchy with styles):
${JSON.stringify(deepData, null, 2)}

INSTRUCTIONS:
1. Analyze the Figma design data above — understand layout, colors, typography, images
2. Create ONLY: src/components/${frameName}.tsx (a section component)
3. This is a SECTION of a larger page - it will be composed into a parent page component
4. Match the Figma design faithfully:
   - Layout: use flexbox (flex, flex-col, gap-*) matching the Figma layout modes
   - Colors: extract hex values from fills in globalVars.styles
   - Spacing: use Tailwind classes matching the layout dimensions/padding/gaps
   - Typography: match font sizes, weights, and colors
   - Images: use the imageUrl field from IMAGE fills in the Figma data (these are the actual design images)
5. Make it fully RESPONSIVE (sm:, md:, lg: breakpoints)
6. All buttons/links need hover/focus states (transition-colors, hover:bg-*)
7. Use lucide-react icons where appropriate
8. Export as default

CRITICAL RULES:
- This is a SECTION component, not a page - do NOT create a route for it
- It will be imported and used by a parent page component
- Write the file using write_file tool, then call finish_task`;

            } else {
                // PAGE - full page with route
                const routePath = `/${frameName.toLowerCase().replace(/\s+/g, '-')}`;

                prompt = `Build the COMPLETE React page for the Figma frame "${frameName}".

AVAILABLE SHADCN PRIMITIVES (already installed — use freely):
${installedPrimitives || 'button, input, card, badge, label, separator'}

ALREADY BUILT COMPONENTS (import and reuse — do NOT rebuild):
${builtComponents || '(none yet)'}

${sharedComponentContext}

FIGMA DESIGN DATA (complete node hierarchy with styles):
${JSON.stringify(deepData, null, 2)}

INSTRUCTIONS:
1. Analyze the Figma design data above — understand layout, colors, typography, components, images
2. Decide what files to create:
   - ALWAYS create: src/pages/${frameName}.tsx (the main page)
   - OPTIONALLY create: src/components/[ComponentName].tsx for any reusable sections you identify
   - If a shared component is listed above, create it at that path
3. Match the Figma design faithfully:
   - Layout: use flexbox (flex, flex-col, gap-*) matching the Figma layout modes
   - Colors: extract hex values from fills in globalVars.styles
   - Spacing: use Tailwind classes matching the layout dimensions/padding/gaps
   - Typography: match font sizes, weights, and colors
   - Images: use the imageUrl field from IMAGE fills in the Figma data (these are the actual design images from Figma)
4. Make it fully RESPONSIVE (sm:, md:, lg: breakpoints)
5. All buttons/links need hover/focus states (transition-colors, hover:bg-*)
6. Import ALL components you create in the page file
7. Use export default for the page component
8. Write each file using write_file tool, then call finish_task

CRITICAL RULES:
- The page must render ALL visible sections (header, hero, content, footer etc.)
- Import every component you create
- Page route will be: ${routePath}
- Use lucide-react icons where appropriate`;
            }

            await this.agent.run(prompt, {
                fileKey: this.fileKey,
                registry: this.getRegistryForAgent(),
                onFileGenerated: this.onFileGenerated,
                signal: this.signal,
                logger: this.logger,
                costTracker: this.costTracker,
                journeyTracker: this.journeyTracker,
                recursionLimit: 50
            });

            // Register based on frame type
            if (frameType === 'PAGE') {
                // Register as page with route
                const routePath = `/${frameName.toLowerCase().replace(/\s+/g, '-')}`;

                this.registry.pages[frameId] = {
                    id: frameId,
                    name: frameName,
                    filePath: `src/pages/${frameName}.tsx`,
                    route: routePath,
                    componentsUsed: [],
                    flow: flow.id
                };

                if (!this.registry.routes.find(r => r.path === routePath)) {
                    this.registry.routes.push({
                        path: routePath,
                        componentId: frameId,
                        flow: flow.id,
                        status: "ACTIVE"
                    });
                }
            } else {
                // Register as component (LAYOUT_COMPONENT or SECTION)
                const componentId = `frame:${frameId}`;
                const componentPath = `src/components/${frameName}.tsx`;

                this.registry.components[componentId] = {
                    id: componentId,
                    name: frameName,
                    filePath: componentPath,
                    type: 'COMPONENT'
                };

                logger.info(`     Registered as ${frameType}: ${componentPath}`);
            }

            // Register any additional component files the agent created
            await this.scanAndRegisterNewComponents();

            this.registry.completedFrames.push(frameId);
            this.registry.inProgress = { flow: null, frame: null };
            await this.saveRegistry();

            const typeLabel = frameType === 'PAGE' ? 'Page' : frameType === 'LAYOUT_COMPONENT' ? 'Layout Component' : 'Section';
            logger.success(`  ${typeLabel} "${frameName}" built`);

        } catch (error) {
            logger.error(`Failed to build frame ${frameName}`, error);

            if (retryCount < maxRetries) {
                logger.info(`     Retrying frame ${frameName}...`);
                return await this.buildFrameInOneShot(flow, frameName, frameId, frameType, sharedComponents, retryCount + 1);
            }

            if (!this.registry.failedFrames.includes(frameId)) {
                this.registry.failedFrames.push(frameId);
            }
            this.registry.inProgress = { flow: null, frame: null };
            await this.saveRegistry();
            throw error;
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // After each frame build, scan for any new component files the agent wrote
    // and register them so subsequent frames can import them
    // ─────────────────────────────────────────────────────────────────────────
    private async scanAndRegisterNewComponents() {
        const componentsDir = path.join(this.outputDir, 'src', 'components');
        if (!fs.existsSync(componentsDir)) return;

        for (const entry of fs.readdirSync(componentsDir, { withFileTypes: true })) {
            if (!entry.isFile() || !entry.name.endsWith('.tsx')) continue;
            if (entry.name.startsWith('ui')) continue; // skip ui/ dir files

            const componentName = entry.name.replace('.tsx', '');
            const id = `component:${componentName.toLowerCase()}`;

            if (!this.registry.components[id]) {
                this.registry.components[id] = {
                    id,
                    name: componentName,
                    filePath: `src/components/${entry.name}`,
                    type: "COMPONENT"
                };
            }
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Foundation setup (programmatic, unchanged from original)
    // ─────────────────────────────────────────────────────────────────────────
    private async ensureFoundation() {
        if (this.registry.completedFlows.includes("foundation_setup")) return;

        // If workspace is already on disk (e.g. Supabase restore after Railway restart),
        // skip base project copy — just ensure node_modules symlink exists.
        const packageJsonPath = path.join(this.outputDir, "package.json");
        if (fs.existsSync(packageJsonPath)) {
            logger.info("✓ Foundation exists on disk — skipping base copy");
            const sharedNodeModules = path.resolve(process.cwd(), ".shared-node-modules");
            const targetNodeModules = path.join(this.outputDir, "node_modules");
            if (fs.existsSync(sharedNodeModules) && !fs.existsSync(targetNodeModules)) {
                try {
                    fs.symlinkSync(sharedNodeModules, targetNodeModules, 'junction');
                } catch { /* non-fatal */ }
            }
            return;
        }

        logger.info(" Phase 3: Setting up Foundation...");

        const baseProjectPath = path.resolve(process.cwd(), "base-project");
        const sharedNodeModules = path.resolve(process.cwd(), ".shared-node-modules");
        const targetNodeModules = path.join(this.outputDir, "node_modules");

        try {
            logger.info("  Copying base project files...");
            this.copyDirectory(baseProjectPath, this.outputDir);

            const { execSync } = await import('child_process');

            if (!fs.existsSync(sharedNodeModules)) {
                logger.info("  Installing dependencies in shared location (one-time setup)...");
                fs.mkdirSync(path.dirname(sharedNodeModules), { recursive: true });
                execSync('npm install', { cwd: this.outputDir, stdio: 'inherit' });
                const currentNodeModules = path.join(this.outputDir, 'node_modules');
                if (fs.existsSync(currentNodeModules)) {
                    fs.renameSync(currentNodeModules, sharedNodeModules);
                }
            }

            try {
                if (fs.existsSync(targetNodeModules)) {
                    try {
                        const linkTarget = fs.readlinkSync(targetNodeModules);
                        if (path.resolve(linkTarget) !== path.resolve(sharedNodeModules)) {
                            fs.rmSync(targetNodeModules, { recursive: true, force: true });
                        }
                    } catch {
                        fs.rmSync(targetNodeModules, { recursive: true, force: true });
                    }
                }
                if (!fs.existsSync(targetNodeModules)) {
                    logger.info("  Linking to shared node_modules...");
                    fs.symlinkSync(sharedNodeModules, targetNodeModules, 'junction');
                }
            } catch (junctionError: any) {
                logger.warn(`Junction failed: ${junctionError.message}, copying...`);
                this.copyDirectory(sharedNodeModules, targetNodeModules);
            }

            // Auto-register all shadcn primitives from base-project template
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

                logger.success(`  Registered ${componentFiles.length} shadcn primitives`);
            }

            this.registry.completedFlows.push("foundation_setup");
            await this.saveRegistry();

            // Emit base files to frontend immediately
            this.emitBaseFiles();

            logger.success(" Foundation ready");
        } catch (error) {
            logger.error("Foundation setup failed", error);
            throw error;
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Post-processing: Wire all routes programmatically (0 LLM calls)
    // ─────────────────────────────────────────────────────────────────────────
    private async wireRoutesInApp() {
        logger.info(" Wiring all routes in App.tsx...");

        const pages = Object.values(this.registry.pages);
        if (pages.length === 0) {
            logger.warn("No pages to wire");
            return;
        }

        const imports = pages
            .map(p => {
                const componentName = p.name.replace(/[^a-zA-Z0-9]/g, '');
                return `import ${componentName} from './pages/${componentName}';`;
            })
            .join('\n');

        const routes = pages
            .map(p => {
                const componentName = p.name.replace(/[^a-zA-Z0-9]/g, '');
                return `        <Route path="${p.route}" element={<${componentName} />} />`;
            })
            .join('\n');

        // Smart root route selection: prefer Home, Landing, Index, Main
        const rootPagePatterns = /^(home|landing|index|main|product[- ]?detail)$/i;
        const rootPage = pages.find(p => rootPagePatterns.test(p.name)) || pages[0];
        const defaultComponent = rootPage.name.replace(/[^a-zA-Z0-9]/g, '');

        if (rootPage !== pages[0]) {
            logger.info(`   Selected "${rootPage.name}" as root route (matched pattern)`);
        }

        const appContent = `import React from "react";
import { Routes, Route } from "react-router-dom";
${imports}

const App = () => {
  return (
    <Routes>
        <Route path="/" element={<${defaultComponent} />} />
${routes}
    </Routes>
  );
};

export default App;
`;

        const appPath = path.join(this.outputDir, 'src/App.tsx');
        fs.writeFileSync(appPath, appContent);
        this.onFileGenerated?.({ path: '/src/App.tsx', content: appContent });

        logger.success(`Wired ${pages.length} routes in App.tsx`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Utilities (unchanged from original)
    // ─────────────────────────────────────────────────────────────────────────

    private async fetchDeepNode(nodeId: string): Promise<any> {
        const cacheKey = `${this.projectId || 'default'}-${this.fileKey}-${nodeId}`;

        const memCached = frameMemoryCache.get(cacheKey);
        if (memCached && Date.now() - memCached.timestamp < MEMORY_CACHE_TTL) {
            logger.info(`     Frame cache hit (memory): ${nodeId}`);
            return memCached.data;
        }

        if (this.projectId) {
            const cached = await cacheService.get(this.projectId, this.fileKey, 'frame', nodeId);
            if (cached) {
                logger.info(`     Frame cache hit (database): ${nodeId}`);
                frameMemoryCache.set(cacheKey, { data: cached, timestamp: Date.now() });
                return cached;
            }
        }

        logger.info(`     Fetching frame from Figma API: ${nodeId}`);
        const response = await fetch(`${FIGMA_API_BASE}/files/${this.fileKey}/nodes?ids=${nodeId}`, {
            headers: this.figmaAuthHeader
        });

        if (!response.ok) {
            throw new Error(`Figma API error: ${response.statusText}`);
        }

        const data = await response.json();
        const simplified = simplifyRawFigmaObject(data, allExtractors);

        if (this.projectId) {
            cacheService.set(this.projectId, this.fileKey, 'frame', simplified, nodeId)
                .catch(err => logger.warn(`Failed to cache frame: ${err.message}`));
        }

        frameMemoryCache.set(cacheKey, { data: simplified, timestamp: Date.now() });
        return simplified;
    }

    /**
     * Recursively extract all imageRef values from frame data
     */
    private extractImageRefs(obj: any, refs: string[] = []): string[] {
        if (!obj || typeof obj !== 'object') return refs;

        if (obj.imageRef && typeof obj.imageRef === 'string') {
            if (!refs.includes(obj.imageRef)) {
                refs.push(obj.imageRef);
            }
        }

        if (Array.isArray(obj)) {
            for (const item of obj) {
                this.extractImageRefs(item, refs);
            }
        } else {
            for (const key in obj) {
                this.extractImageRefs(obj[key], refs);
            }
        }

        return refs;
    }

    /**
     * Fetch image URLs from Figma API for all imageRefs in this file
     */
    private async fetchImageUrls(): Promise<Record<string, string>> {
        try {
            const response = await fetch(`${FIGMA_API_BASE}/files/${this.fileKey}/images`, {
                headers: this.figmaAuthHeader
            });

            if (!response.ok) {
                logger.warn(`Failed to fetch image URLs: ${response.statusText}`);
                return {};
            }

            const data = await response.json();
            return data.meta?.images || {};
        } catch (error) {
            logger.warn(`Error fetching image URLs: ${error}`);
            return {};
        }
    }

    /**
     * Recursively replace imageRef hashes with actual URLs
     */
    private replaceImageRefs(obj: any, urlMap: Record<string, string>): void {
        if (!obj || typeof obj !== 'object') return;

        if (obj.imageRef && typeof obj.imageRef === 'string' && urlMap[obj.imageRef]) {
            obj.imageUrl = urlMap[obj.imageRef];
            // Keep imageRef for reference but add imageUrl
        }

        if (Array.isArray(obj)) {
            for (const item of obj) {
                this.replaceImageRefs(item, urlMap);
            }
        } else {
            for (const key in obj) {
                this.replaceImageRefs(obj[key], urlMap);
            }
        }
    }

    public getOutputDir(): string {
        return this.outputDir;
    }

    public getJourney(): Journey {
        return this.journeyTracker.getJourney();
    }

    public getSandpackFiles(): Record<string, { code: string; hidden?: boolean }> {
        const files: Record<string, { code: string; hidden?: boolean }> = {};

        const configFiles = [
            { diskPath: "package.json",       sandpackPath: "/package.json" },
            { diskPath: "index.html",         sandpackPath: "/index.html" },
            { diskPath: "vite.config.ts",     sandpackPath: "/vite.config.ts",    hidden: true },
            { diskPath: "tsconfig.json",      sandpackPath: "/tsconfig.json",     hidden: true },
            { diskPath: "tsconfig.node.json", sandpackPath: "/tsconfig.node.json", hidden: true },
            { diskPath: "tsconfig.app.json",  sandpackPath: "/tsconfig.app.json", hidden: true },
            { diskPath: "tailwind.config.js", sandpackPath: "/tailwind.config.js", hidden: true },
            { diskPath: "postcss.config.js",  sandpackPath: "/postcss.config.js", hidden: true }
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

    private emitBaseFiles() {
        if (!this.onFileGenerated) return;
        logger.info(" Emitting base files to frontend...");

        const webExtensions = [".ts", ".tsx", ".js", ".jsx", ".css", ".json", ".svg", ".html"];

        const configFiles = [
            { diskPath: "tailwind.config.js", sandpackPath: "/tailwind.config.js" },
            { diskPath: "postcss.config.js",  sandpackPath: "/postcss.config.js" }
        ];

        for (const { diskPath, sandpackPath } of configFiles) {
            const fullPath = path.join(this.outputDir, diskPath);
            if (fs.existsSync(fullPath)) {
                this.onFileGenerated({ path: sandpackPath, content: fs.readFileSync(fullPath, "utf-8") });
            }
        }

        const emitDirectory = (dir: string, sandpackPath: string) => {
            if (!fs.existsSync(dir)) return;
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const fullPath = path.join(dir, entry.name);
                const entryPath = `${sandpackPath}/${entry.name}`;
                if (entry.isDirectory()) {
                    emitDirectory(fullPath, entryPath);
                } else if (entry.isFile() && webExtensions.includes(path.extname(entry.name).toLowerCase())) {
                    this.onFileGenerated!({ path: entryPath, content: fs.readFileSync(fullPath, "utf-8") });
                }
            }
        };

        const srcDir = path.join(this.outputDir, "src");
        if (fs.existsSync(srcDir)) emitDirectory(srcDir, "/src");
        logger.info(" Base files emitted");
    }

    private loadRegistry(): BuildRegistry {
        if (fs.existsSync(this.registryPath)) {
            return JSON.parse(fs.readFileSync(this.registryPath, "utf-8"));
        }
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
        this.registryLock = this.registryLock.then(async () => {
            fs.writeFileSync(this.registryPath, JSON.stringify(this.registry, null, 2));

            if (this.projectId) {
                try {
                    const { supabase: sb } = await import('./auth/supabase.js');
                    const totalFlows = this.plan?.flows.length || 0;
                    const completedDataFlows = this.registry.completedFlows.filter(
                        f => f !== 'foundation_setup' && f !== 'routing_setup' && f !== 'global_plan'
                    ).length;
                    const newStatus = completedDataFlows >= totalFlows ? 'complete' : 'generating';
                    await sb.from('projects').update({ status: newStatus }).eq('id', this.projectId);
                } catch (err) {
                    console.error('Error syncing registry to database:', err);
                }
            }
        });

        await this.registryLock;
    }

    private getRegistryForAgent(): string[] {
        return Object.values(this.registry.components)
            .filter(c => !c.id.startsWith('_'))
            .map(c => c.name);
    }

    private copyDirectory(src: string, dest: string) {
        if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
        for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
            const srcPath = path.join(src, entry.name);
            const destPath = path.join(dest, entry.name);
            if (entry.isDirectory()) {
                this.copyDirectory(srcPath, destPath);
            } else {
                fs.copyFileSync(srcPath, destPath);
            }
        }
    }
}
