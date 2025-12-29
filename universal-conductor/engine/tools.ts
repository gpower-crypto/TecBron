/**
 * Engine Tools
 * Custom tools for the LangGraph agent to interact with the system
 */

import { tool } from "@langchain/core/tools";
import { z } from "zod";
import * as fs from "fs";
import * as path from "path";
import { execSync } from "child_process";

export function createTools(outputDir: string) {
    const absoluteOutputDir = path.resolve(process.cwd(), outputDir);

    const writeFile = tool(
        async ({ filePath, content }) => {
            const fullPath = path.join(absoluteOutputDir, filePath);
            const dir = path.dirname(fullPath);

            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            fs.writeFileSync(fullPath, content, "utf-8");
            return `Successfully wrote file to ${filePath}`;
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
                console.log(`Executing command in ${absoluteOutputDir}: ${command}`);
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

    return [writeFile, readFile, listFiles, runCommand];
}
