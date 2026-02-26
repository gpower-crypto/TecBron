/**
 * Engine Tools
 * Custom tools for the LangGraph agent to interact with the system
 */

import { tool } from "@langchain/core/tools";
import { z } from "zod";
import * as fs from "fs";
import * as path from "path";
import { execSync } from "child_process";
import { logger } from "../conductor/utils/logger.js";

export function createTools(
    outputDir: string,
    onFileGenerated?: (file: { path: string; content: string }) => void
) {
    const absoluteOutputDir = path.resolve(process.cwd(), outputDir);

    const writeFile = tool(
        async ({ filePath, content }) => {
            // Sanitize filename: remove spaces, ensure proper casing
            const sanitizedPath = filePath
                .split('/')
                .map(segment => {
                    // Remove spaces from filename/directory names
                    return segment.replace(/\s+/g, '');
                })
                .join('/');

            const fullPath = path.join(absoluteOutputDir, sanitizedPath);
            const dir = path.dirname(fullPath);

            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            fs.writeFileSync(fullPath, content, "utf-8");

            // Fire real-time callback so the frontend code panel updates immediately
            if (onFileGenerated) {
                const sandpackPath = sanitizedPath.startsWith('/') ? sanitizedPath : `/${sanitizedPath}`;
                onFileGenerated({ path: sandpackPath, content });
            }

            // Warn if path was changed
            if (sanitizedPath !== filePath) {
                return `Successfully wrote file to ${sanitizedPath} (sanitized from: ${filePath})`;
            }
            return `Successfully wrote file to ${sanitizedPath}`;
        },
        {
            name: "write_file",
            description: "Write content to a file in the project. Always use relative paths from project root.",
            schema: z.object({
                filePath: z.string().describe("Relative path from project root"),
                content: z.string().describe("Content to write")
            })
        }
    );

    const readFile = tool(
        async ({ filePath }) => {
            const fullPath = path.join(absoluteOutputDir, filePath);
            if (!fs.existsSync(fullPath)) {
                return `Error: File ${filePath} not found.`;
            }
            return fs.readFileSync(fullPath, "utf-8");
        },
        {
            name: "read_file",
            description: "Read content from a file in the project.",
            schema: z.object({
                filePath: z.string().describe("Relative path from project root")
            })
        }
    );

    const listFiles = tool(
        async ({ dirPath = "." }) => {
            const fullPath = path.join(absoluteOutputDir, dirPath);
            if (!fs.existsSync(fullPath)) {
                return `Error: Directory ${dirPath} not found.`;
            }

            const entries = fs.readdirSync(fullPath, { withFileTypes: true });
            return entries.map(e => `${e.isDirectory() ? "[DIR] " : "[FILE] "}${e.name}`).join("\n");
        },
        {
            name: "list_files",
            description: "List files and directories in a specific path.",
            schema: z.object({
                dirPath: z.string().optional().describe("Directory to list, relative to project root")
            })
        }
    );

    const runCommand = tool(
        async ({ command }) => {
            try {
                logger.info(`⚙️  Running: ${command}`);
                const output = execSync(command, {
                    cwd: absoluteOutputDir,
                    encoding: "utf-8",
                    stdio: "pipe"
                });
                return output || "Command executed successfully with no output.";
            } catch (error: any) {
                return `Error executing command: ${error.message}\nStderr: ${error.stderr}`;
            }
        },
        {
            name: "run_command",
            description: "Run a shell command in the project root (e.g., npm install, npx tsc). Use sparingly and avoid interactive commands if possible.",
            schema: z.object({
                command: z.string().describe("The shell command to run")
            })
        }
    );

    const installShadcnComponent = tool(
        async ({ componentName }) => {
            try {
                const cmd = `npx shadcn-ui@latest add ${componentName} -y`;
                logger.info(`📦 Installing ${componentName} component...`);
                execSync(cmd, {
                    cwd: absoluteOutputDir,
                    encoding: "utf-8",
                    stdio: "pipe"
                });
                return `Successfully installed shadcn component: ${componentName}`;
            } catch (error: any) {
                // This is the CRITICAL feedback loop mechanism
                return `Error: Component "${componentName}" failed to install. shadcn CLI output: ${error.stderr || error.message}. Try again with a valid shadcn component name (e.g. use 'dialog' instead of 'modal').`;
            }
        },
        {
            name: "install_shadcn_component",
            description: "Installs a shadcn/ui component. If it fails, the error will tell you why so you can correct the name.",
            schema: z.object({
                componentName: z.string().describe("The name of the component to install (e.g. 'button', 'card')")
            })
        }
    );

    const finishTask = tool(
        async ({ filesCreated, exports }) => {
            // Validation: Ensure claimed files actually exist
            for (const file of filesCreated) {
                const fullPath = path.join(absoluteOutputDir, file);
                if (!fs.existsSync(fullPath)) {
                    return `Error: You claimed to create ${file} but it does not exist in the output directory.`;
                }
            }
            return `Task completed successfully. Files registered: ${filesCreated.join(", ")}`;
        },
        {
            name: "finish_task",
            description: "CRITICAL: Call this tool when your task is complete. Report all files created and their primary exports (with Figma Node IDs if applicable).",
            schema: z.object({
                filesCreated: z.array(z.string()).describe("List of relative paths to files created or modified"),
                exports: z.array(z.object({
                    id: z.string().describe("The Figma Node ID this export corresponds to (if applicable)"),
                    name: z.string().describe("The name of the exported component/page"),
                    type: z.enum(["component", "page", "util"]),
                    path: z.string().describe("Relative path to the file containing this export")
                })).describe("List of primary exports and their metadata")
            })
        }
    );

    const editFile = tool(
        async ({ filePath, oldText, newText }) => {
            const fullPath = path.join(absoluteOutputDir, filePath);
            if (!fs.existsSync(fullPath)) {
                return `Error: File ${filePath} not found.`;
            }

            const content = fs.readFileSync(fullPath, "utf-8");

            // Check if oldText exists
            if (!content.includes(oldText)) {
                return `Error: Could not find the exact text to replace in ${filePath}. Make sure oldText matches exactly (including whitespace).`;
            }

            // Check for multiple matches
            const matches = content.split(oldText).length - 1;
            if (matches > 1) {
                return `Error: Found ${matches} matches for oldText in ${filePath}. Please provide more context in oldText to make it unique.`;
            }

            const updatedContent = content.replace(oldText, newText);
            fs.writeFileSync(fullPath, updatedContent, "utf-8");

            // Fire real-time callback
            if (onFileGenerated) {
                const sandpackPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
                onFileGenerated({ path: sandpackPath, content: updatedContent });
            }

            return `Successfully edited ${filePath}`;
        },
        {
            name: "edit_file",
            description: "Make a surgical edit to an existing file by replacing specific text. Much faster than rewriting the entire file. Use this for small changes like updating a className, changing a color, or modifying a prop.",
            schema: z.object({
                filePath: z.string().describe("Relative path to the file to edit"),
                oldText: z.string().describe("The exact text to replace (must be unique in the file)"),
                newText: z.string().describe("The new text to insert")
            })
        }
    );

    return [writeFile, editFile, readFile, listFiles, runCommand, installShadcnComponent, finishTask];
}
