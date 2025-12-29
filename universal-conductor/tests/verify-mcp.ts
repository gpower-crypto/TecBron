/**
 * Phase 1 Verification Script
 * usage: npx ts-node tests/verify-mcp.ts <figma_file_key>
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config();

async function testFigmaMCP(fileKey: string) {
    console.log("🧪 TESTING: Figma MCP Server...");

    const apiKey = process.env.FIGMA_API_KEY;
    if (!apiKey || apiKey.startsWith("xoxb-your")) {
        console.error("❌ SKIP: FIGMA_API_KEY not found in .env");
        return;
    }

    // Path to our compiled or ts-node executable server
    // We use ts-node to run the source directly
    const serverPath = path.resolve(process.cwd(), "context-layer/figma-mcp.ts");

    const transport = new StdioClientTransport({
        command: "npx",
        args: ["tsx", serverPath]
    });

    const client = new Client({ name: "tester", version: "1.0.0" }, { capabilities: {} });

    try {
        await client.connect(transport);
        console.log("✅ CONNECTED to Figma MCP");

        console.log("🔍 LISTING TOOLS...");
        const tools = await client.listTools();
        console.log("   Tools found:", tools.tools.map(t => t.name).join(", "));

        if (!fileKey) {
            console.log("⚠️ No file key provided, skipping fetch test.");
        } else {
            console.log(`🔍 FETCHING STRUCTURE for ${fileKey}...`);
            const result = await client.callTool({
                name: "fetch_file_structure",
                arguments: {
                    fileKey: fileKey,
                    authToken: apiKey
                }
            });

            // @ts-ignore
            const data = result.content[0].text;
            console.log("✅ FETCH SUCCESS. Structure length:", data.length);
            console.log("   Preview:", data.substring(0, 100) + "...");
        }

    } catch (err) {
        console.error("❌ ERROR:", err);
    } finally {
        await client.close();
    }
}

async function main() {
    const args = process.argv.slice(2);
    const fileKey = args[0]; // Optional: Pass a real Figma file key to test fetch

    await testFigmaMCP(fileKey);
}

main();
