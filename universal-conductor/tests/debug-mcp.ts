
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";

dotenv.config();

const API_KEY = process.env.FIGMA_API_KEY;
const FILE_KEY = "mpUju8jQNgo3YvulsV63mR";
const NODE_ID = "10:2275";

async function verifyMcpTransport() {
    console.log("🛠️ Verifying MCP Transport with Surgical Extraction");

    // Use tsx to run the server
    const serverPath = path.resolve(process.cwd(), "context-layer/figma-mcp.ts");
    const transport = new StdioClientTransport({
        command: "npx",
        args: ["tsx", serverPath]
    });

    const client = new Client(
        { name: "debugger", version: "1.0.0" },
        { capabilities: {} }
    );

    try {
        await client.connect(transport);
        console.log("✅ MCP Client Connected");

        // Attempt a very simple fetch first (node extraction)
        console.log(`📡 Calling fetch_node for ${NODE_ID}`);

        // Add a timeout race
        const timeout = new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Timeout after 15s")), 15000)
        );

        const call = client.callTool({
            name: "fetch_node",
            arguments: {
                fileKey: FILE_KEY,
                nodeId: NODE_ID,
                authToken: API_KEY!
            }
        });

        const result: any = await Promise.race([call, timeout]);

        console.log("✅ Tool Call Successful");
        const content = JSON.parse(result.content[0].text);
        console.log("📦 Simplified Node Name:", content.name);
        console.log("📦 Simplified Node Type:", content.type);

        // Save for inspection
        fs.writeFileSync("tests/debug_node_output.json", JSON.stringify(content, null, 2));

    } catch (error) {
        console.error("❌ MCP Error:", error);
    } finally {
        await client.close();
    }
}

if (API_KEY) {
    verifyMcpTransport();
} else {
    console.error("No API Key");
}
