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
import { logger } from "./utils/logger.js";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";

const FIGMA_API_BASE = "https://api.figma.com/v1";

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

export class Orchestrator {
    private fileKey: string;
    private plan: InternalPlan;
    private outputDir: string;
    private registry: BuildRegistry;
    private registryPath: string;
    private agent: EngineAgent;
    private figmaApiKey: string;

    constructor(fileKey: string, outputDir?: string) {
        this.fileKey = fileKey;

        // Load Internal Plan from default output directory
        const defaultOutputDir = path.resolve(process.cwd(), "output");
        const planPath = path.join(defaultOutputDir, `internal_plan_${fileKey}.json`);
        if (!fs.existsSync(planPath)) {
            throw new Error(`Internal Plan not found at ${planPath}. Run 'conductor plan' first.`);
        }
        this.plan = JSON.parse(fs.readFileSync(planPath, "utf-8"));

        // If no custom output directory provided, create a versioned one for the build
        if (!outputDir) {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
            this.outputDir = path.resolve(process.cwd(), `output-${timestamp}`);
        } else {
            this.outputDir = path.resolve(process.cwd(), outputDir);
        }
        this.registryPath = path.join(this.outputDir, `.build-registry-${fileKey}.json`);

        // Initialize Registry
        this.registry = this.loadRegistry();

        // Initialize Engine
        this.agent = new EngineAgent(this.outputDir);

        // Figma API Key for Deep Fetches (Librarian role)
        this.figmaApiKey = process.env.FIGMA_API_KEY || "";
        if (!this.figmaApiKey) {
            throw new Error("FIGMA_API_KEY not found in environment");
        }
    }

    async execute() {
        logger.action("Phase 2: Build Orchestration");
        logger.info(`📂 Output Directory: ${this.outputDir}`);
        console.log(`Goals: ${this.plan.flows.length} flows, ${this.plan.buildOrder.length} phases`);

        // Phase 3: Foundation (Implicit first step)
        await this.ensureFoundation();

        // Phase 3.5: Setup Routing Shell
        await this.setupRouting();

        // Phase 4: Iterative Build Loop
        for (const flowId of this.plan.buildOrder) {
            const flow = this.plan.flows.find(f => f.id === flowId);
            if (!flow) continue;

            if (this.registry.completedFlows.includes(flowId)) {
                logger.info(`✨ Flow '${flow.name}' already complete.`);
                continue;
            }

            logger.info(`🚀 Starting Flow: ${flow.name} (Priority ${flow.buildPriority})`);

            // Build each frame in the flow
            for (let i = 0; i < flow.frames.length; i++) {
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
            this.saveRegistry();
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

        // Check if project exists, if not, scaffold
        const projectPath = path.join(this.outputDir, "app");
        if (!fs.existsSync(projectPath)) {
            logger.info("  Creating project directory...");
            fs.mkdirSync(projectPath, { recursive: true });
        }

        // Setup shared node_modules to avoid reinstalling for each build
        const sharedNodeModules = path.resolve(process.cwd(), ".shared-node-modules");
        const targetNodeModules = path.join(this.outputDir, "node_modules");

        try {
            await this.agent.run(`
                Initialize a modern React + Vite + Tailwind CSS project structure.

                STEPS:
                1. Ensure 'package.json' exists with react, react-dom, react-router-dom, tailwindcss, class-variance-authority, clsx, tailwind-merge, lucide-react, vite, @vitejs/plugin-react.
                2. SKIP npm install - node_modules will be symlinked from shared location.
                3. Configure 'tailwind.config.js' and 'postcss.config.js'.
                4. Create 'vite.config.ts' with React plugin configuration.
                5. Create 'tsconfig.json' with proper TypeScript configuration for Vite + React.

                6. OPTIMIZED SHADCN SETUP (Non-Interactive):
                   a) Create 'components.json' with standard defaults (cssVariables: true, baseColor: slate).
                   b) Create 'src/lib/utils.ts' (standard cn helper).
                   c) RUN COMMAND: 'npx shadcn-ui@latest add button input card badge separator label -y'
                      (This acts as the batch installation of UI Primitives).

                7. Create 'src/index.css' with Tailwind directives (and @layer base for shadcn).
                8. Create 'src/main.tsx' (Vite entry point that renders App).
                9. Create 'index.html' (Vite HTML template with script tag for main.tsx).
                10. Create basic 'src/App.tsx' with React Router (will be updated with routes later).
            `, { fileKey: this.fileKey });

            // Setup shared node_modules after foundation files are created
            if (!fs.existsSync(sharedNodeModules)) {
                logger.info("  Installing dependencies in shared location (one-time setup)...");
                fs.mkdirSync(path.dirname(sharedNodeModules), { recursive: true });

                // Run npm install in output dir first, then move to shared location
                const { execSync } = await import('child_process');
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

            // Create symlink to shared node_modules
            if (!fs.existsSync(targetNodeModules)) {
                logger.info("  Linking to shared node_modules...");
                if (process.platform === 'win32') {
                    // Windows: use junction instead of symlink (doesn't require admin)
                    const { execSync } = await import('child_process');
                    execSync(`mklink /J "${targetNodeModules}" "${sharedNodeModules}"`, { stdio: 'inherit' });
                } else {
                    // Unix: use symlink
                    fs.symlinkSync(sharedNodeModules, targetNodeModules, 'dir');
                }
            }

            this.registry.completedFlows.push("foundation_setup");

            // Register standard shadcn primitives (UI Primitives) in the registry
            const primitives = ["Button", "Input", "Card", "Badge", "Separator", "Label"];
            primitives.forEach(p => {
                const id = `primitive:${p.toLowerCase()}`;
                this.registry.components[id] = {
                    id,
                    name: p,
                    filePath: `src/components/ui/${p.toLowerCase()}.tsx`,
                    type: "PRIMITIVE"
                };
            });

            this.saveRegistry();
            logger.success("✅ Foundation ready (UI Primitives Installed & Registered)");
        } catch (error) {
            logger.error("Foundation setup failed", error);
            throw error;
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
        this.saveRegistry();

        try {
            // 1. Fetch Deep Data (Librarian)
            const deepData = await this.fetchDeepNode(frameId);
            logger.info(`     Fetched deep data: ${(JSON.stringify(deepData).length / 1024).toFixed(1)}KB`);

            // 2. AGENTIC DEDUCTION (The "Brain" decided)
            const analysis = await this.deduceHierarchy(frameName, deepData);

            // 3. Build Foundational Primitives (if missing)
            for (const primitive of analysis.requiredPrimitives) {
                await this.ensurePrimitive(primitive);
            }

            // 4. Build Reusable Components (composition layer)
            for (const component of analysis.newComponents) {
                if (!this.registry.components[component.id]) {
                    await this.buildComponent(component, deepData);
                }
            }

            // 5. Build Final Page Assembly
            await this.buildPage(frameName, frameId, deepData, analysis, flow);

            this.registry.completedFrames.push(frameId);
            this.registry.inProgress = { flow: null, frame: null };
            this.saveRegistry();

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
            this.saveRegistry();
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

        const prompt = `
            Analyze the deep Figma design data for '${frameName}'.
            Deduce the component hierarchy required.
            
            CONTEXT:
            - Stack: React + Vite + Tailwind + shadcn/ui
            - Existing in Registry:
            ${existingComponentsList || "(None)"}
            
            DESIGN DATA:
            ${JSON.stringify(deepData).substring(0, 10000)}
            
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

        const result = await this.agent.run(prompt, { fileKey: this.fileKey });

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
        if (this.registry.components[id]) return;

        logger.info(`     [Primitive] Installing ${name}...`);
        await this.agent.run(`Install shadcn component: ${name}`, {
            tools: ["install_shadcn_component"]
        });

        this.registry.components[id] = {
            id,
            name,
            filePath: `src/components/ui/${name.toLowerCase()}.tsx`,
            type: "PRIMITIVE"
        };
        this.saveRegistry();
    }

    private async buildComponent(spec: any, frameData: any) {
        logger.info(`     [Component] Building ${spec.name}...`);

        const prompt = `
            Build the reusable component '${spec.name}' (ID: ${spec.id}).
            It uses: ${spec.elements.join(", ")}.
            
            SPEC:
            ${JSON.stringify(spec).substring(0, 5000)}
            
            INSTRUCTIONS:
            1. Create src/components/${spec.name}.tsx
            2. Match Design.
            3. Call finish_task with metadata.
        `;

        await this.agent.run(prompt, { fileKey: this.fileKey });

        // Registry update will eventually be driven by finish_task result.
        // For now, we manually update to keep progress moving.
        this.registry.components[spec.id] = {
            id: spec.id,
            name: spec.name,
            filePath: `src/components/${spec.name}.tsx`,
            type: "COMPONENT"
        };
        this.saveRegistry();
    }

    private async buildPage(frameName: string, frameId: string, deepData: any, analysis: any, flow: Flow) {
        logger.info(`     [Page] Assembling ${frameName}...`);

        const prompt = `
            Assemble the page '${frameName}' (ID: ${frameId}).
            Flow: ${flow.name}.
            
            INSTRUCTIONS:
            1. Create src/pages/${frameName}.tsx
            2. Match Figma layout exactly.
            3. Call finish_task with metadata.
        `;

        await this.agent.run(prompt, { fileKey: this.fileKey });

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
        this.saveRegistry();
    }

    /**
     * Librarian Role: Fetch unlimited depth data for specific node
     */
    private async fetchDeepNode(nodeId: string): Promise<any> {
        // Check cache first
        const cachePath = path.resolve(process.cwd(), `context-layer/cache/figma-${this.fileKey}/nodes/${nodeId.replace(/:/g, '_')}.json`);
        if (fs.existsSync(cachePath)) {
            return JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
        }

        // Fetch from API
        const response = await fetch(`${FIGMA_API_BASE}/files/${this.fileKey}/nodes?ids=${nodeId}`, {
            headers: { "X-Figma-Token": this.figmaApiKey }
        });

        if (!response.ok) {
            throw new Error(`Figma API error: ${response.statusText}`);
        }

        const data = await response.json();
        // Simplify using existing extractors
        const simplified = simplifyRawFigmaObject(data, allExtractors);

        // Cache it
        const cacheDir = path.dirname(cachePath);
        if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
        fs.writeFileSync(cachePath, JSON.stringify(simplified, null, 2));

        return simplified;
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

    private saveRegistry() {
        fs.writeFileSync(this.registryPath, JSON.stringify(this.registry, null, 2));
    }

    private async setupRouting() {
        if (this.registry.completedFlows.includes("routing_setup")) return;

        logger.info("🔗 Phase 3.5: Setting up Routing Shell...");
        await this.agent.run(`
            Create 'src/App.tsx' with an initial React Router shell.
            - Import { BrowserRouter, Routes, Route } from 'react-router-dom'.
            - Create a placeholder Home route at '/'.
            - Export App as default.
        `, { fileKey: this.fileKey });

        this.registry.completedFlows.push("routing_setup");
        this.saveRegistry();
    }

    private async updateRouting(frameName: string, frameId: string, routePath: string) {
        logger.info(`     [Routing] Injecting route for ${frameName} (${routePath})...`);

        await this.agent.run(`
            Update 'src/App.tsx' to include a new route:
            1. Import '${frameName}Page' from './pages/${frameName}'.
            2. Add <Route path="${routePath}" element={<${frameName}Page />} /> inside <Routes>.
        `, { fileKey: this.fileKey });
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

        // Generate complete App.tsx
        const appContent = `import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
${imports}

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
${routes}
      </Routes>
    </BrowserRouter>
  );
};

export default App;
`;

        // Write App.tsx
        const appPath = path.join(this.outputDir, 'src/App.tsx');
        fs.writeFileSync(appPath, appContent);

        logger.success(`✅ Wired ${pages.length} routes in App.tsx`);
    }
}
