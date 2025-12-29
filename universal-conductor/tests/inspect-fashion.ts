/**
 * Fashion Ecommerce Design Inspection
 * Tests the FIGMA MCP server against the provided Fashion Ecommerce design.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";

dotenv.config();

async function inspectFashion(fileKey: string, nodeId?: string) {
    console.log(`🧪 INSPECTING: Figma File ${fileKey}...`);

    const apiKey = process.env.FIGMA_API_KEY;
    if (!apiKey) {
        console.error("❌ ERROR: FIGMA_API_KEY not found in .env");
        return;
    }

    const serverPath = path.resolve(process.cwd(), "context-layer/figma-mcp.ts");

    const transport = new StdioClientTransport({
        command: "npx",
        args: ["tsx", serverPath]
    });

    const client = new Client({ name: "inspector", version: "1.0.0" }, { capabilities: {} });

    try {
        await client.connect(transport);
        console.log("✅ CONNECTED to Figma MCP");

        // 1. Fetch File Structure
        console.log("🔍 FETCHING STRUCTURE...");
        const structResult = await client.callTool({
            name: "fetch_file_structure",
            arguments: {
                fileKey: fileKey,
                authToken: apiKey
            }
        });

        // @ts-ignore
        const struct = JSON.parse(structResult.content[0].text);
        const structPath = path.join(process.cwd(), "tests", "fashion_structure.json");
        fs.writeFileSync(structPath, JSON.stringify(struct, null, 2));
        console.log(`✅ Saved structure to ${structPath}`);

        // 2. Fetch Specific Node (if provided)
        if (nodeId) {
            console.log(`🔍 FETCHING NODE ${nodeId}...`);
            const nodeResult = await client.callTool({
                name: "fetch_node",
                arguments: {
                    fileKey: fileKey,
                    nodeId: nodeId,
                    authToken: apiKey
                }
            });

            // @ts-ignore
            const node = JSON.parse(nodeResult.content[0].text);
            const nodePath = path.join(process.cwd(), "tests", `fashion_node_${nodeId.replace(/:/g, '_')}.json`);
            fs.writeFileSync(nodePath, JSON.stringify(node, null, 2));
            console.log(`✅ Saved node detail to ${nodePath}`);
        }

    } catch (err) {
        console.error("❌ ERROR:", err);
    } finally {
        await client.close();
    }
}

// Target URL: https://www.figma.com/design/mpUju8jQNgo3YvulsV63mR/Fashion-Ecommerce-Website?node-id=10-2275&m=dev
const FASHION_FILE_KEY = "mpUju8jQNgo3YvulsV63mR";
const FASHION_NODE_ID = "10:2275"; // Note: Figma uses : in IDs, the URL might show - if encoded

inspectFashion(FASHION_FILE_KEY, FASHION_NODE_ID);
