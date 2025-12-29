/**
 * FileSystem MCP Server (The "Eyes" for Local Repos)
 * 
 * This module allows the Universal Conductor to read/write files 
 * in the user's project, treating the filesystem as a "Context Server".
 * 
 * It wraps standard `fs` calls in MCP Tools.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as fs from "fs/promises";
import * as path from "path";

// 1. Create the Server
const server = new McpServer({
    name: "fs-mcp",
    version: "1.0.0",
});

// 2. Define the Tools
// TOOL: list_files
server.tool(
    "list_files",
    { directory: z.string() },
    async ({ directory }: { directory: string }) => {
        try {
            const files = await fs.readdir(directory, { withFileTypes: true });
            return {
                content: [{ type: "text", text: JSON.stringify(files.map(f => f.name)) }],
            };
        } catch (err: any) {
            return { content: [{ type: "text", text: `Error: ${err.message}` }], isError: true };
        }
    }
);

// TOOL: read_file
server.tool(
    "read_file",
    { filepath: z.string() },
    async ({ filepath }: { filepath: string }) => {
        try {
            const content = await fs.readFile(filepath, "utf-8");
            return {
                content: [{ type: "text", text: content }],
            };
        } catch (err: any) {
            return { content: [{ type: "text", text: `Error: ${err.message}` }], isError: true };
        }
    }
);

// 3. Connect via Stdio
async function run() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}

run().catch(console.error);
