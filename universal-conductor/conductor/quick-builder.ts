/**
 * Quick Builder
 *
 * Simplified pipeline for rapid component/page generation.
 * No planning phase - goes straight to code generation.
 *
 * Key differences from Full Pipeline:
 * - No Figma analysis
 * - No flow mapping
 * - No build registry (single-shot)
 * - Lower recursion limit (30 vs 150)
 * - Builds on existing base template
 * - Completes in <30 seconds
 */

import * as fs from "fs";
import * as path from "path";
import { EngineAgent } from "../engine/agent.js";
import { logger } from "./utils/logger.js";
import { execSync } from "child_process";
import { JourneyTracker, Journey } from "./utils/journey-tracker.js";

export interface QuickBuildRequest {
    prompt: string;
    sessionId?: string; // For conversation memory - enables iterative refinement
    signal?: AbortSignal; // For cancellation - abort mid-generation
    onFileGenerated?: (file: { path: string; content: string }) => void;
    onProgress?: (msg: string) => void; // Stream status/retry messages to the chat panel
    logger?: any; // Session-specific logger for capturing agent journey
    costTracker?: any; // Cost tracker for usage-based billing
}

export interface SandpackFiles {
    [path: string]: {
        code: string;
        hidden?: boolean;
    };
}

export interface QuickBuildResult {
    success: boolean;
    outputDir: string;
    filesCreated: string[];
    duration: number; // milliseconds
    error?: string;
    sandpackFiles?: SandpackFiles; // Files formatted for Sandpack preview
    journey?: Journey; // Structured agent execution timeline
}

// Resolve workspace root: WORKSPACES_DIR env var (Railway: /projects, local: ./workspaces)
const WORKSPACES_DIR = process.env.WORKSPACES_DIR
    ? path.resolve(process.env.WORKSPACES_DIR)
    : path.resolve(process.cwd(), 'workspaces');

export class QuickBuilder {
    private outputDir: string;
    private agent: EngineAgent;
    private onFileGenerated?: (file: { path: string; content: string }) => void;
    private modifiedFiles: Set<string> = new Set(); // Track actually modified files

    /**
     * @param projectId - Supabase project UUID (= sessionId). Used as the workspace folder name.
     *                    Each project gets one stable folder for its lifetime.
     */
    constructor(projectId: string) {
        this.outputDir = path.join(WORKSPACES_DIR, projectId);
        this.agent = new EngineAgent(this.outputDir, projectId); // Pass projectId for session persistence
    }

    /**
     * Main entry point: Quick generation from text prompt
     */
    async build(request: QuickBuildRequest): Promise<QuickBuildResult> {
        const startTime = Date.now();

        // Reset modified files tracker for this build
        this.modifiedFiles.clear();

        // Store callback for emitBaseFiles to use
        this.onFileGenerated = request.onFileGenerated;

        // Create journey tracker for structured execution logging
        const journeyTracker = new JourneyTracker();

        logger.action("Quick Builder: Starting Rapid Generation");
        console.log(` Output: ${this.outputDir}`);
        logger.info(` Request: ${request.prompt}`);

        try {
            // Step 1: Ensure workspace exists (skipped automatically if already set up)
            await this.ensureBaseProject(request.sessionId);

            // Reset modified files tracker after emitting base files
            // (emitBaseFiles sends all workspace files to frontend for file explorer,
            //  but we only want to track files actually modified by the agent)
            this.modifiedFiles.clear();

            // Check for abort after potentially long setup step
            if (request.signal?.aborted) {
                throw new DOMException("Generation aborted by user", "AbortError");
            }

            // Step 2: Direct generation (no planning)
            const filesCreated = await this.generateCode(request, journeyTracker);

            // Check for abort after generation
            if (request.signal?.aborted) {
                throw new DOMException("Generation aborted by user", "AbortError");
            }

            // Step 3: Post-generation validation (optional)
            await this.validateGenerated();

            // Step 4: Format files for Sandpack preview
            const sandpackFiles = this.formatForSandpack();

            const duration = Date.now() - startTime;

            logger.success(`Quick Build Complete in ${(duration / 1000).toFixed(1)}s`);

            // Get journey data for database storage
            const journey = journeyTracker.getJourney();

            return {
                success: true,
                outputDir: this.outputDir,
                filesCreated,
                duration,
                sandpackFiles,
                journey
            };

        } catch (error: any) {
            const duration = Date.now() - startTime;
            logger.error("Quick Build Failed", error);

            return {
                success: false,
                outputDir: this.outputDir,
                filesCreated: [],
                duration,
                error: error.message
            };
        } finally {
            await this.agent.close();
        }
    }

    /**
     * Ensure workspace is ready. Three cases:
     * 1. Workspace exists on disk → skip (instant, works for follow-ups)
     * 2. Workspace missing but Supabase has sandpack_files → restore from Supabase (cloud restart recovery)
     * 3. Neither → fresh setup from base-project template
     */
    private async ensureBaseProject(projectId?: string) {
        const packageJsonPath = path.join(this.outputDir, "package.json");

        // Case 1: Workspace already on disk
        if (fs.existsSync(packageJsonPath)) {
            logger.info("✓ Workspace exists — skipping setup (follow-up generation)");
            // Don't emit base files for follow-ups — frontend already has them from previous generation
            return;
        }

        // Case 2: Try to restore from Supabase if projectId is known
        if (projectId) {
            const restored = await this.restoreFromSupabase(projectId);
            if (restored) {
                // Workspace restored from database — frontend will load files from sandpack_files
                return;
            }
        }

        // Case 3: Fresh workspace setup from base-project template
        logger.info(" Setting up base project template...");

        const baseProjectPath = path.resolve(process.cwd(), "base-project");
        const sharedNodeModules = path.resolve(process.cwd(), ".shared-node-modules");
        const targetNodeModules = path.join(this.outputDir, "node_modules");

        try {
            logger.info("  Copying base project files...");
            this.copyDirectory(baseProjectPath, this.outputDir);

            if (fs.existsSync(sharedNodeModules)) {
                logger.info("  Linking to shared node_modules...");
                if (!fs.existsSync(targetNodeModules)) {
                    if (process.platform === 'win32') {
                        try {
                            execSync(`mklink /J "${targetNodeModules}" "${sharedNodeModules}"`, { stdio: 'pipe', shell: 'cmd.exe' });
                            logger.info("  Junction created successfully");
                        } catch (linkError: any) {
                            logger.warn(`  Junction failed (${linkError.message}), npm install will handle node_modules`);
                        }
                    } else {
                        fs.symlinkSync(sharedNodeModules, targetNodeModules, 'dir');
                    }
                }
            } else {
                logger.info("  Installing dependencies (first time setup)...");
                execSync('npm install', { cwd: this.outputDir, stdio: 'inherit' });

                const currentNodeModules = path.join(this.outputDir, 'node_modules');
                if (fs.existsSync(currentNodeModules)) {
                    fs.mkdirSync(path.dirname(sharedNodeModules), { recursive: true });
                    fs.renameSync(currentNodeModules, sharedNodeModules);

                    if (process.platform === 'win32') {
                        try {
                            execSync(`mklink /J "${targetNodeModules}" "${sharedNodeModules}"`, { stdio: 'pipe', shell: 'cmd.exe' });
                            logger.info("  Junction created successfully");
                        } catch (linkError: any) {
                            logger.warn(`  Junction failed (${linkError.message}), keeping node_modules in place`);
                            // Move it back if junction failed
                            if (!fs.existsSync(targetNodeModules)) {
                                fs.renameSync(sharedNodeModules, currentNodeModules);
                            }
                        }
                    } else {
                        fs.symlinkSync(sharedNodeModules, targetNodeModules, 'dir');
                    }
                }
            }

            const uiDir = path.join(this.outputDir, "src", "components", "ui");
            if (!fs.existsSync(uiDir)) {
                logger.info("  Installing core shadcn components...");
                execSync('npx shadcn-ui@latest add button input card badge separator label -y', {
                    cwd: this.outputDir,
                    stdio: 'pipe'
                });
            }

            // Emit all base files to frontend immediately so file explorer and preview work from the start
            this.emitBaseFiles();

            logger.success("Base project ready");

        } catch (error) {
            logger.error("Base project setup failed", error);
            throw error;
        }
    }

    /**
     * Restore workspace from Supabase sandpack_files (cloud restart recovery).
     * Writes all files to disk so the agent can continue working on the project.
     * Returns true if restore succeeded, false if no data found.
     */
    private async restoreFromSupabase(projectId: string): Promise<boolean> {
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_KEY;
        if (!supabaseUrl || !supabaseKey) return false;

        try {
            logger.info("  Workspace missing — checking Supabase for previous generation...");

            const { createClient } = await import("@supabase/supabase-js");
            const supabase = createClient(supabaseUrl, supabaseKey);

            // Get the latest generation for this project
            const { data } = await supabase
                .from("generations")
                .select("sandpack_files")
                .eq("project_id", projectId)
                .order("version", { ascending: false })
                .limit(1)
                .single();

            if (!data?.sandpack_files) {
                logger.info("  No previous generation in Supabase — fresh setup");
                return false;
            }

            logger.info("  Restoring workspace from Supabase...");
            const sandpackFiles = data.sandpack_files as Record<string, { code: string }>;

            for (const [filePath, fileData] of Object.entries(sandpackFiles)) {
                const diskPath = path.join(this.outputDir, filePath.replace(/^\//, ''));
                fs.mkdirSync(path.dirname(diskPath), { recursive: true });
                fs.writeFileSync(diskPath, fileData.code, 'utf-8');
            }

            // Re-link node_modules (sandpack_files never includes node_modules)
            const sharedNodeModules = path.resolve(process.cwd(), ".shared-node-modules");
            const targetNodeModules = path.join(this.outputDir, "node_modules");
            if (fs.existsSync(sharedNodeModules) && !fs.existsSync(targetNodeModules)) {
                if (process.platform === 'win32') {
                    try {
                        execSync(`mklink /J "${targetNodeModules}" "${sharedNodeModules}"`, { stdio: 'pipe', shell: 'cmd.exe' });
                        logger.info("  Junction to shared node_modules created");
                    } catch (linkError: any) {
                        logger.warn(`  Junction failed (${linkError.message}), workspace may be incomplete`);
                    }
                } else {
                    fs.symlinkSync(sharedNodeModules, targetNodeModules, 'dir');
                }
            }

            // sandpack_files stores hidden:true for components/ui but the actual
            // shadcn source files may not have been saved. Ensure they're present.
            const uiDir = path.join(this.outputDir, "src", "components", "ui");
            if (!fs.existsSync(uiDir)) {
                logger.info("  Re-installing shadcn components (not in snapshot)...");
                execSync('npx shadcn-ui@latest add button input card badge separator label -y', {
                    cwd: this.outputDir,
                    stdio: 'pipe'
                });
            }

            logger.success("Workspace restored from Supabase");
            return true;

        } catch (err) {
            logger.warn("Supabase restore failed, falling back to fresh setup");
            return false;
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

    /**
     * Generate code directly from prompt (no planning)
     */
    private async generateCode(request: QuickBuildRequest, journeyTracker: JourneyTracker): Promise<string[]> {
        logger.info("Generating code...");
        console.log(`Workspace: ${this.outputDir}`);

        const existingContext = this.readExistingProjectContext();
        const enhancedPrompt = this.buildEnhancedPrompt(request.prompt, existingContext);

        // Wrap callback to track which files were actually modified
        const trackingCallback = request.onFileGenerated ? (file: { path: string; content: string }) => {
            this.modifiedFiles.add(file.path);
            request.onFileGenerated!(file);
        } : undefined;

        await this.agent.run(enhancedPrompt, {
            fileKey: "quick-build",
            sessionId: request.sessionId,
            disableHistory: false,                      //  Enable conversation memory for iterative refinement
            onFileGenerated: trackingCallback,          // Track + stream files
            onProgress: request.onProgress,             // Retry / status messages stream to chat
            logger: request.logger,                     // Session logger for agent journey
            signal: request.signal,                     // AbortSignal for cancellation
            costTracker: request.costTracker,           // Cost tracker for usage-based billing
            journeyTracker: journeyTracker              // Journey tracker for structured execution timeline
        });

        // Return only the files that were actually modified (not all workspace files)
        const filesCreated = Array.from(this.modifiedFiles);

        logger.info(`Modified ${filesCreated.length} file(s)`);
        filesCreated.forEach(f => logger.info(`   - ${f}`));

        return filesCreated;
    }

    /**
     * Read existing project files to inject as context into the prompt.
     * Always reads App.tsx (routes). For src/pages/ and src/components/ (non-ui),
     * reads files up to a reasonable size limit so the prompt stays focused.
     */
    private readExistingProjectContext(): string {
        const srcDir = path.join(this.outputDir, "src");
        if (!fs.existsSync(srcDir)) return "";

        const MAX_FILE_BYTES = 8000; // skip very large generated files
        const sections: string[] = [];

        const readIfExists = (relPath: string) => {
            const full = path.join(this.outputDir, relPath);
            if (!fs.existsSync(full)) return;
            try {
                const raw = fs.readFileSync(full, "utf-8");
                const content = raw.length > MAX_FILE_BYTES
                    ? raw.slice(0, MAX_FILE_BYTES) + "\n// ... (truncated)"
                    : raw;
                sections.push(`### ${relPath}\n\`\`\`tsx\n${content}\n\`\`\``);
            } catch { /* skip unreadable */ }
        };

        const readDir = (dir: string, relBase: string) => {
            if (!fs.existsSync(dir)) return;
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                if (entry.isFile() && (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts"))) {
                    readIfExists(path.join(relBase, entry.name));
                }
            }
        };

        // Always include routing hub first
        readIfExists("src/App.tsx");
        // Then pages and top-level components (skip ui/ — those are shadcn internals)
        readDir(path.join(srcDir, "pages"), "src/pages");
        readDir(path.join(srcDir, "components"), "src/components");

        if (sections.length === 0) return "";
        return sections.join("\n\n");
    }

    /**
     * Build enhanced prompt with context and constraints
     */
    private buildEnhancedPrompt(userPrompt: string, existingContext: string): string {
        const contextSection = existingContext
            ? `**EXISTING PROJECT FILES (read these carefully before making any changes):**

${existingContext}

**IMPORTANT:** You MUST modify the existing files above to fulfil the request. Do NOT create a new page or component if the feature already belongs in an existing one. Preserve existing routes in App.tsx unless need be according the development requirements and user request.

`
            : "";

        return `You are building a React component/page based on this request:

**USER REQUEST:**
${userPrompt}

${contextSection}**REASONING FIRST (think before acting):**
Before making any changes, analyze:
1. What specific issue needs to be fixed or feature needs to be added?
2. Which file(s) are affected? (Often just 1-2 files need changes)
3. What type of change is needed? (CSS fix, prop addition, new component, etc.)
4. Can this be done with edit_file (small surgical change) or needs write_file (major rewrite)?

**YOUR TASK:**
1. Read the existing files above and understand the current project structure
2. Determine which existing file(s) need to be modified vs. which new files to create
3. Make the minimal set of changes needed to fulfil the request
4. Use existing shadcn/ui components (button, input, card, badge, separator, label are already installed)
5. If you need additional shadcn components, use install_shadcn_component tool first
6. Follow modern React patterns (no unnecessary imports)
7. Use Tailwind CSS for styling
8. Ensure all code is type-safe TypeScript

**UI QUALITY (CRITICAL):**
- Every page MUST be fully responsive (use sm:, md:, lg: Tailwind breakpoints)
- All buttons/links MUST have hover, focus, and active states (transition-colors, hover:bg-*, focus:ring-2)
- Use proper visual hierarchy: distinct heading/body sizes, consistent spacing rhythm
- Add subtle depth: shadow-sm, borders, background layers
- Use lucide-react icons to enhance clarity
- Images: use Unsplash URLs (https://images.unsplash.com/photo-...) for realistic placeholder images
- Lists/grids: show 3-6 realistic sample items with real-looking data
- Forms: proper labels, placeholder text, validation states
- Navigation: use Link from react-router-dom, working onClick handlers
- NO empty pages that only render a title — every page must have full meaningful content

**CONSTRAINTS:**
- Keep it simple and focused on the request
- Don't over-engineer or add unnecessary features
- Use react-router-dom Link for navigation (NOT next/link)
- Use standard <img> tags for images (NOT next/image)
- Remove spaces from all filenames
- NEVER remove existing routes from App.tsx — only add new ones

**WORKFLOW:**
1. Read existing files to understand the current implementation
2. Determine the MINIMAL set of changes needed:
   - For NEW files: use write_file
   - For SMALL CHANGES (CSS, imports, single props, etc.): use edit_file with exact text replacement
   - For LARGE CHANGES (complete rewrites, new sections): use write_file
3. Make each change incrementally (one file at a time)
4. Update App.tsx routing if adding new pages
5. Call finish_task when complete

**CRITICAL - Tool Selection:**
- edit_file is MUCH faster for small changes (z-index fixes, color changes, adding a className, etc.)
- Only use write_file when you need to rewrite >30% of a file or create a new file
- NEVER rewrite files that don't need changes

Build exactly what was requested - no more, no less.
`;
    }

    /**
     * Scan output directory for created files
     */
    private scanCreatedFiles(): string[] {
        const files: string[] = [];
        const srcDir = path.join(this.outputDir, "src");

        if (!fs.existsSync(srcDir)) {
            return [];
        }

        const scanDir = (dir: string, relativePath: string = "") => {
            const entries = fs.readdirSync(dir, { withFileTypes: true });

            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                const relPath = path.join(relativePath, entry.name);

                if (entry.isDirectory()) {
                    scanDir(fullPath, relPath);
                } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
                    files.push(relPath);
                }
            }
        };

        scanDir(srcDir, "src");

        return files;
    }

    /**
     * Optional: Run TypeScript validation
     */
    private async validateGenerated() {
        logger.info(" Running TypeScript validation...");

        try {
            const tsconfigPath = path.join(this.outputDir, "tsconfig.json");
            if (!fs.existsSync(tsconfigPath)) {
                logger.warn("No tsconfig.json found, skipping validation");
                return;
            }

            execSync('npx tsc --noEmit', {
                cwd: this.outputDir,
                encoding: 'utf-8',
                stdio: 'pipe'
            });

            logger.success("TypeScript validation passed");

        } catch (error: any) {
            // TypeScript errors are not fatal for quick builds
            logger.warn("TypeScript validation found issues (non-fatal):");
            if (error.stdout) {
                const errorLines = error.stdout.split('\n').slice(0, 10); // Show first 10 errors
                errorLines.forEach((line: string) => logger.warn(`   ${line}`));
            }
        }
    }

    /**
     * Format generated files for Sandpack in-browser preview
     * Sandpack requires files in a specific format with paths starting with /
     */
    private formatForSandpack(): SandpackFiles {
        const files: SandpackFiles = {};

        // Read config files
        const configFiles = [
            { diskPath: "package.json", sandpackPath: "/package.json" },
            { diskPath: "index.html", sandpackPath: "/index.html" },
            { diskPath: "vite.config.ts", sandpackPath: "/vite.config.ts", hidden: true },
            { diskPath: "tsconfig.json", sandpackPath: "/tsconfig.json", hidden: true },
            { diskPath: "tsconfig.node.json", sandpackPath: "/tsconfig.node.json", hidden: true },
            { diskPath: "tsconfig.app.json", sandpackPath: "/tsconfig.app.json", hidden: true },
            { diskPath: "tailwind.config.js", sandpackPath: "/tailwind.config.js", hidden: true },
            { diskPath: "postcss.config.js", sandpackPath: "/postcss.config.js", hidden: true }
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

        // Read src directory recursively
        const srcDir = path.join(this.outputDir, "src");
        if (fs.existsSync(srcDir)) {
            this.addDirectoryToSandpack(srcDir, "/src", files);
        }

        return files;
    }

    /**
     * Recursively add directory contents to Sandpack files
     */
    private addDirectoryToSandpack(dir: string, sandpackPath: string, files: SandpackFiles): void {
        const entries = fs.readdirSync(dir, { withFileTypes: true });

        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            const entryPath = `${sandpackPath}/${entry.name}`;

            if (entry.isDirectory()) {
                this.addDirectoryToSandpack(fullPath, entryPath, files);
            } else if (entry.isFile()) {
                // Include common web file extensions
                const ext = path.extname(entry.name).toLowerCase();
                const webExtensions = [".ts", ".tsx", ".js", ".jsx", ".css", ".json", ".svg", ".html"];

                if (webExtensions.includes(ext)) {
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
    }

    /**
     * Emit all base files immediately after foundation setup.
     * This populates the frontend file explorer and enables preview to work from the start.
     * Includes config files, base src/ files, and pre-installed ui/lib/hooks folders.
     */
    private emitBaseFiles() {
        if (!this.onFileGenerated) return; // No callback registered, skip

        logger.info(" Emitting base files to frontend...");

        const webExtensions = [".ts", ".tsx", ".js", ".jsx", ".css", ".json", ".svg", ".html"];

        // Only emit user-visible config files (not package.json, vite.config, etc.)
        const configFiles = [
            { diskPath: "tailwind.config.js", sandpackPath: "/tailwind.config.js" },
            { diskPath: "postcss.config.js",  sandpackPath: "/postcss.config.js" }
        ];

        for (const { diskPath, sandpackPath } of configFiles) {
            const fullPath = path.join(this.outputDir, diskPath);
            if (fs.existsSync(fullPath)) {
                this.onFileGenerated?.({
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
                    this.onFileGenerated?.({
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

        logger.info(` Emitted base files (file explorer now populated)`);
    }

    /**
     * Get the output directory path
     */
    getOutputDir(): string {
        return this.outputDir;
    }
}
