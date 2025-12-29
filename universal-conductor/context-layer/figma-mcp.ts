/**
 * Figma MCP Server (The "Eyes")
 * 
 * IMPLEMENTATION:
 * 1. fetch_structure (The Map): Gets the file skeleton (depth=2) to understand the layout.
 * 2. fetch_node (The Surgery): Gets a specific node's full data for processing.
 * 
 * SECURITY:
 * Accepts `authToken` as an argument to allow specific customer context.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as fs from "fs";
import * as path from "path";
// Use published figma-developer-mcp package (includes normalization + optimization)
import { simplifyRawFigmaObject, allExtractors, collapseSvgContainers } from "figma-developer-mcp";

const server = new McpServer({
    name: "figma-mcp",
    version: "1.0.0",
});

const API_BASE = "https://api.figma.com/v1";
const CACHE_ROOT = path.join(process.cwd(), "context-layer", "cache");

// --- HELPERS ---

function getCachePath(type: "files" | "nodes", id: string) {
    return path.join(CACHE_ROOT, type, `${id.replace(/:/g, "_")}.json`);
}

function getFromCache(type: "files" | "nodes", id: string) {
    const p = getCachePath(type, id);
    if (fs.existsSync(p)) {
        console.error(`Cache Hit: ${type}/${id}`);
        return JSON.parse(fs.readFileSync(p, "utf-8"));
    }
    return null;
}

function saveToCache(type: "files" | "nodes", id: string, data: any) {
    const p = getCachePath(type, id);
    const dir = path.dirname(p);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf-8");
    console.error(`Cached: ${type}/${id}`);
}

function getHeaders(token: string) {
    return {
        "X-Figma-Token": token,
        "Content-Type": "application/json"
    };
}

async function figmaRequest(endpoint: string, token: string) {
    const res = await fetch(`${API_BASE}${endpoint}`, { headers: getHeaders(token) });
    if (!res.ok) {
        throw new Error(`Figma API Error ${res.status}: ${res.statusText}`);
    }
    return res.json();
}

// --- CUSTOM TOOLS (ALIGNED TO ARCHITECTURE) ---

/**
 * TOOL 1: GET FIGMA DATA (Unified tool for files and nodes)
 * Fetches and simplifies Figma data with normalization.
 * Matches the external library's get_figma_data pattern.
 */
server.tool(
    "get_figma_data",
    {
        fileKey: z.string().describe("The Figma File ID"),
        nodeId: z.string().optional().describe("Optional specific node ID to fetch"),
        depth: z.number().optional().describe("Optional traversal depth limit"),
        authToken: z.string().describe("User's Personal Access Token")
    },
    async ({ fileKey, nodeId, depth, authToken }: { fileKey: string; nodeId?: string; depth?: number; authToken: string }) => {
        try {
            const cacheKey = nodeId ? `${fileKey}_${nodeId}` : fileKey;
            const cacheType = nodeId ? "nodes" : "files";

            // Check Cache First
            const cached = getFromCache(cacheType, cacheKey);
            if (cached) {
                console.error(`Cache Hit: ${cacheType}/${cacheKey}`);
                return { content: [{ type: "text", text: JSON.stringify(cached) }] };
            }

            // Build API endpoint
            let endpoint = `/files/${fileKey}`;
            if (nodeId) {
                endpoint += `/nodes?ids=${nodeId}`;
            }
            if (depth !== undefined) {
                endpoint += nodeId ? `&depth=${depth}` : `?depth=${depth}`;
            }

            console.error(`Cache Miss: fetching from ${endpoint}`);
            const rawApiResponse = await figmaRequest(endpoint, authToken);

            // Apply external library's extraction with normalization
            console.error(`Simplifying data using extractors with normalization`);
            const simplifiedDesign = simplifyRawFigmaObject(rawApiResponse, allExtractors, {
                maxDepth: depth,
                afterChildren: collapseSvgContainers
            });

            // Format result to include all metadata
            const result = {
                metadata: {
                    name: rawApiResponse.name,
                    fileKey: fileKey,
                    nodeId: nodeId
                },
                nodes: simplifiedDesign.nodes,
                components: simplifiedDesign.components || [],
                componentSets: simplifiedDesign.componentSets || [],
                globalVars: simplifiedDesign.globalVars
            };

            // Cache the simplified result
            saveToCache(cacheType, cacheKey, result);

            return {
                content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
            };
        } catch (err: any) {
            console.error(`Error in get_figma_data:`, err);
            return { content: [{ type: "text", text: `Error: ${err.message}` }], isError: true };
        }
    }
);


// --- STARTUP ---

async function run() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Figma MCP Server running on Stdio...");
}

run().catch((err) => {
    console.error("Fatal Error:", err);
});
