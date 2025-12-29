/**
 * Orchestrator (The Project Manager)
 * Manages the build execution using the master plan
 * 
 * This is the DETERMINISTIC part of Phase 2 - it:
 * 1. Reads master_plan.json
 * 2. Tracks build registry (what's been built)
 * 3. Manages task queue (what's next)
 * 4. Delegates to Engine (Phase 3)
 */

import * as fs from "fs";
import * as path from "path";
import { MasterPlan } from "./planner.js";
import { EngineAgent } from "../engine/agent.js";

interface BuildRegistry {
    completed: string[];
    failed: string[];
    inProgress: string | null;
}

export class Orchestrator {
    private masterPlan: MasterPlan;
    private outputDir: string;
    private registry: BuildRegistry;
    private registryPath: string;
    private agent: EngineAgent;

    constructor(masterPlan: MasterPlan, outputDir: string) {
        this.masterPlan = masterPlan;
        this.outputDir = outputDir;
        this.registryPath = path.join(outputDir, ".build-registry.json");

        // Load or initialize registry
        this.registry = this.loadRegistry();

        // Initialize Engine Agent
        this.agent = new EngineAgent(this.outputDir);
    }

    async execute() {
        console.log("\n🎯 Starting build orchestration...\n");

        // Ensure output directory exists
        if (!fs.existsSync(this.outputDir)) {
            fs.mkdirSync(this.outputDir, { recursive: true });
        }

        // Phase 3a-3c: Agentic Scaffolding
        if (!this.registry.completed.includes("foundation")) {
            console.log("📦 Phase 3a-3c: Agentic Scaffolding...");
            try {
                this.registry.inProgress = "foundation";
                this.saveRegistry();

                const scaffoldTask = `Initialize a new Next.js project with Tailwind CSS, shadcn/ui, and Drizzle ORM. 
                Configure tailwind.config.ts based on these tokens: ${JSON.stringify(this.masterPlan.tokens)}.
                Create shared/schema.ts based on this schema: ${JSON.stringify(this.masterPlan.database_schema)}.`;

                await this.agent.run(scaffoldTask, {
                    registry: this.registry.completed,
                    fileKey: this.masterPlan.fileKey
                });

                this.registry.completed.push("foundation");
                this.registry.inProgress = null;
                this.saveRegistry();
                console.log("  ✅ Foundation complete");
            } catch (error) {
                console.error("  ❌ Foundation failed:", error);
                throw error;
            }
        }

        // Phase 3d-4: Build components and pages
        console.log("\n🔨 Phase 3d-4: Building components and pages...\n");

        for (const item of this.masterPlan.build_order) {
            if (this.registry.completed.includes(item)) {
                console.log("  ✓ " + item + " (already built)");
                continue;
            }

            console.log("  🔨 Building: " + item);
            this.registry.inProgress = item;
            this.saveRegistry();

            try {
                // Find node ID if available in component map
                const nodeId = this.masterPlan.component_registry[item];

                let task = `Build the ${item} component/page. 
                If it's a page, assemble it using existing components in the registry.
                Ensure it's responsive and matches the theme.`;

                if (nodeId) {
                    task += `\nUse the Figma design spec from node ID: ${nodeId}.`;
                }

                await this.agent.run(task, {
                    registry: this.registry.completed,
                    fileKey: this.masterPlan.fileKey
                });

                this.registry.completed.push(item);
                this.registry.inProgress = null;
                this.saveRegistry();

                console.log("  ✅ " + item + " complete");
            } catch (error) {
                console.error("  ❌ " + item + " failed:", error);
                this.registry.failed.push(item);
                this.registry.inProgress = null;
                this.saveRegistry();

                throw error; // Stop on first failure
            }
        }

        await this.agent.close();

        console.log("\n✅ All tasks complete!");
        console.log("\n📊 Build Summary:");
        console.log("  - Completed: " + this.registry.completed.length);
        console.log("  - Failed: " + this.registry.failed.length);
    }

    private async simulateBuild(item: string): Promise<void> {
        // Simulate build time
        await new Promise(resolve => setTimeout(resolve, 500));

        // Create a placeholder file
        const filePath = path.join(this.outputDir, item + ".tsx");
        const content = "// " + item + " component\n" +
            "// TODO: Implement with Engine (Phase 3)\n\n" +
            "export function " + item + "() {\n" +
            '  return <div>' + item + '</div>;\n' +
            "}\n";

        fs.writeFileSync(filePath, content, "utf-8");
    }

    private loadRegistry(): BuildRegistry {
        if (fs.existsSync(this.registryPath)) {
            return JSON.parse(fs.readFileSync(this.registryPath, "utf-8"));
        }

        return {
            completed: [],
            failed: [],
            inProgress: null
        };
    }

    private saveRegistry() {
        fs.writeFileSync(
            this.registryPath,
            JSON.stringify(this.registry, null, 2),
            "utf-8"
        );
    }
}
