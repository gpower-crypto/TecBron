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

export interface QuickBuildRequest {
    prompt: string;
    outputDir?: string;
    skipBaseSetup?: boolean; // If base template already exists
    sessionId?: string; // For conversation memory - enables iterative refinement
    onFileGenerated?: (file: { path: string; content: string }) => void;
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
}

export class QuickBuilder {
    private outputDir: string;
    private agent: EngineAgent;

    constructor(outputDir?: string) {
        // Create timestamped output directory for this build
        if (!outputDir) {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
            this.outputDir = path.resolve(process.cwd(), `output-quick-${timestamp}`);
        } else {
            this.outputDir = path.resolve(process.cwd(), outputDir);
        }

        this.agent = new EngineAgent(this.outputDir);
    }

    /**
     * Main entry point: Quick generation from text prompt
     */
    async build(request: QuickBuildRequest): Promise<QuickBuildResult> {
        const startTime = Date.now();

        logger.action("⚡ Quick Builder: Starting Rapid Generation");
        logger.info(`📂 Output: ${this.outputDir}`);
        logger.info(`📝 Request: ${request.prompt}`);

        try {
            // Step 1: Ensure base project exists
            if (!request.skipBaseSetup) {
                await this.ensureBaseProject();
            }

            // Step 2: Direct generation (no planning)
            const filesCreated = await this.generateCode(request);

            // Step 3: Post-generation validation (optional)
            await this.validateGenerated();

            // Step 4: Format files for Sandpack preview
            const sandpackFiles = this.formatForSandpack();

            const duration = Date.now() - startTime;

            logger.success(`✅ Quick Build Complete in ${(duration / 1000).toFixed(1)}s`);

            return {
                success: true,
                outputDir: this.outputDir,
                filesCreated,
                duration,
                sandpackFiles
            };

        } catch (error: any) {
            const duration = Date.now() - startTime;
            logger.error("❌ Quick Build Failed", error);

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
     * Ensure base project template exists by copying from base-project/
     */
    private async ensureBaseProject() {
        const packageJsonPath = path.join(this.outputDir, "package.json");

        if (fs.existsSync(packageJsonPath)) {
            logger.info("✓ Base project already exists, skipping setup");
            return;
        }

        logger.info("📦 Setting up base project template...");

        // Path to the static base-project template
        const baseProjectPath = path.resolve(process.cwd(), "base-project");

        // Check for shared node_modules to avoid reinstalling
        const sharedNodeModules = path.resolve(process.cwd(), ".shared-node-modules");
        const targetNodeModules = path.join(this.outputDir, "node_modules");

        try {
            // Copy all files from base-project to output directory
            logger.info("  Copying base project files...");
            this.copyDirectory(baseProjectPath, this.outputDir);

            // Link to shared node_modules if available, otherwise install
            if (fs.existsSync(sharedNodeModules)) {
                logger.info("  Linking to shared node_modules...");
                if (process.platform === 'win32') {
                    execSync(`mklink /J "${targetNodeModules}" "${sharedNodeModules}"`, { stdio: 'pipe' });
                } else {
                    fs.symlinkSync(sharedNodeModules, targetNodeModules, 'dir');
                }
            } else {
                logger.info("  Installing dependencies (first time setup)...");
                execSync('npm install', { cwd: this.outputDir, stdio: 'inherit' });

                // Move to shared location for future builds
                const currentNodeModules = path.join(this.outputDir, 'node_modules');
                if (fs.existsSync(currentNodeModules)) {
                    fs.mkdirSync(path.dirname(sharedNodeModules), { recursive: true });
                    fs.renameSync(currentNodeModules, sharedNodeModules);

                    // Re-link
                    if (process.platform === 'win32') {
                        execSync(`mklink /J "${targetNodeModules}" "${sharedNodeModules}"`, { stdio: 'pipe' });
                    } else {
                        fs.symlinkSync(sharedNodeModules, targetNodeModules, 'dir');
                    }
                }
            }

            // Install core shadcn primitives (only on first setup)
            const uiDir = path.join(this.outputDir, "src", "components", "ui");
            if (!fs.existsSync(uiDir)) {
                logger.info("  Installing core shadcn components...");
                execSync('npx shadcn-ui@latest add button input card badge separator label -y', {
                    cwd: this.outputDir,
                    stdio: 'pipe' // Suppress output
                });
            }

            logger.success("✅ Base project ready");

        } catch (error) {
            logger.error("Base project setup failed", error);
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

    /**
     * Generate code directly from prompt (no planning)
     */
    private async generateCode(request: QuickBuildRequest): Promise<string[]> {
        logger.info("🔨 Generating code...");

        const enhancedPrompt = this.buildEnhancedPrompt(request.prompt);

        await this.agent.run(enhancedPrompt, {
            fileKey: "quick-build",
            sessionId: request.sessionId
        });

        // Scan output directory for created files
        const filesCreated = this.scanCreatedFiles();

        logger.info(`📄 Created ${filesCreated.length} files`);
        filesCreated.forEach(f => logger.info(`   - ${f}`));

        return filesCreated;
    }

    /**
     * Build enhanced prompt with context and constraints
     */
    private buildEnhancedPrompt(userPrompt: string): string {
        return `You are building a React component/page based on this request:

**USER REQUEST:**
${userPrompt}

**YOUR TASK:**
1. Analyze the request and determine what files to create
2. Create the necessary components/pages in src/components/ or src/pages/
3. If the request is for a page, update src/App.tsx to add the route
4. Use existing shadcn/ui components (button, input, card, badge, separator, label are already installed)
5. If you need additional shadcn components, use install_shadcn_component tool first
6. Follow modern React patterns (no unnecessary imports)
7. Use Tailwind CSS for styling
8. Ensure all code is type-safe TypeScript

**CONSTRAINTS:**
- Keep it simple and focused on the request
- Don't over-engineer or add unnecessary features
- Use react-router-dom Link for navigation (NOT next/link)
- Use standard <img> tags for images (NOT next/image)
- Remove spaces from all filenames

**WORKFLOW:**
1. Plan which files to create
2. Write each file using write_file
3. If creating a page, update App.tsx with the route
4. Call finish_task when complete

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
        logger.info("🔍 Running TypeScript validation...");

        try {
            const tsconfigPath = path.join(this.outputDir, "tsconfig.json");
            if (!fs.existsSync(tsconfigPath)) {
                logger.warn("⚠️ No tsconfig.json found, skipping validation");
                return;
            }

            execSync('npx tsc --noEmit', {
                cwd: this.outputDir,
                encoding: 'utf-8',
                stdio: 'pipe'
            });

            logger.success("✅ TypeScript validation passed");

        } catch (error: any) {
            // TypeScript errors are not fatal for quick builds
            logger.warn("⚠️ TypeScript validation found issues (non-fatal):");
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
     * Get the output directory path
     */
    getOutputDir(): string {
        return this.outputDir;
    }
}
