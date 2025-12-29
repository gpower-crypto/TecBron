/**
 * Surgical Node Inspection
 * Fetches a single specific node without needing the full structure.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";

dotenv.config();

async function surgicalInspect(fileKey: string, nodeId: string) {
    console.log(`🧪 SURGICAL INSPECTION: Node ${nodeId} in File ${fileKey}...`);

    const apiKey = process.env.FIGMA_API_KEY;
    const serverPath = path.resolve(process.cwd(), "context-layer/figma-mcp.ts");

    const transport = new StdioClientTransport({
        command: "npx",
        args: ["tsx", serverPath]
    });

    const client = new Client({ name: "inspector", version: "1.0.0" }, { capabilities: {} });

    try {
        await client.connect(transport);
        console.log("✅ CONNECTED");

        const result = await client.callTool({
            name: "get_figma_data",
            arguments: {
                fileKey: fileKey,
                nodeId: nodeId,
                authToken: apiKey
            }
        });

        // @ts-ignore
        const node = JSON.parse(result.content[0].text);
        const nodePath = path.join(process.cwd(), "tests", `surgical_node_${nodeId.replace(/:/g, '_')}.json`);
        fs.writeFileSync(nodePath, JSON.stringify(node, null, 2));
        console.log(`✅ Saved simplified node to ${nodePath}`);

    } catch (err) {
        console.error("❌ ERROR:", err);
    } finally {
        await client.close();
    }
}

const FASHION_FILE_KEY = "mpUju8jQNgo3YvulsV63mR";
const FASHION_NODE_ID = "10:2275";

surgicalInspect(FASHION_FILE_KEY, FASHION_NODE_ID);
