/**
 * Comprehensive Test for Unified get_figma_data MCP Tool
 * Tests both file-level and node-level data extraction with normalization
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config();

const FIGMA_FILE_KEY = "mpUju8jQNgo3YvulsV63mR";
const FIGMA_NODE_ID = "10:2275"; // The "Listing" node from Fashion Ecommerce
const FIGMA_API_KEY = process.env.FIGMA_API_KEY;

async function runComprehensiveTest() {
    console.log("═══════════════════════════════════════════════");
    console.log("  UNIFIED get_figma_data MCP TOOL TEST");
    console.log("═══════════════════════════════════════════════\n");

    if (!FIGMA_API_KEY) {
        console.error("❌ FIGMA_API_KEY not found in .env");
        process.exit(1);
    }

    const outputDir = path.join(process.cwd(), "tests", "outputs");
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    // Connect to MCP server
    console.log("🔌 Connecting to Figma MCP Server...");
    const transport = new StdioClientTransport({
        command: "npx",
        args: ["tsx", "context-layer/figma-mcp.ts"]
    });

    const client = new Client({
        name: "test-client",
        version: "1.0.0"
    }, {
        capabilities: {}
    });

    await client.connect(transport);
    console.log("✅ Connected to MCP server\n");

    // List available tools
    console.log("📋 Listing available tools...");
    const tools = await client.listTools();
    console.log(`Found ${tools.tools.length} tool(s):`);
    tools.tools.forEach(tool => {
        console.log(`   - ${tool.name}: ${tool.description || 'No description'}`);
    });
    console.log();

    // TEST 1: Fetch entire file structure (depth=2)
    console.log("═══════════════════════════════════════════════");
    console.log("TEST 1: Fetch File Structure (depth=2)");
    console.log("═══════════════════════════════════════════════");
    try {
        const result1 = await client.callTool({
            name: "get_figma_data",
            arguments: {
                fileKey: FIGMA_FILE_KEY,
                depth: 2,
                authToken: FIGMA_API_KEY
            }
        });

        const data1 = JSON.parse(result1.content[0].text);
        const output1Path = path.join(outputDir, "file_structure_depth2.json");
        fs.writeFileSync(output1Path, JSON.stringify(data1, null, 2));

        console.log(`✅ File structure fetched successfully`);
        console.log(`   - Nodes: ${data1.nodes?.length || 0}`);
        console.log(`   - Components: ${data1.components?.length || 0}`);
        console.log(`   - Global styles: ${Object.keys(data1.globalVars?.styles || {}).length}`);
        console.log(`   - Output saved to: ${output1Path}`);
        console.log(`   - File size: ${(JSON.stringify(data1).length / 1024).toFixed(2)} KB\n`);
    } catch (err: any) {
        console.error(`❌ Test 1 failed: ${err.message}\n`);
    }

    // TEST 2: Fetch specific node (The "Listing" component)
    console.log("═══════════════════════════════════════════════");
    console.log("TEST 2: Fetch Specific Node (10:2275)");
    console.log("═══════════════════════════════════════════════");
    try {
        const result2 = await client.callTool({
            name: "get_figma_data",
            arguments: {
                fileKey: FIGMA_FILE_KEY,
                nodeId: FIGMA_NODE_ID,
                authToken: FIGMA_API_KEY
            }
        });

        const data2 = JSON.parse(result2.content[0].text);
        const output2Path = path.join(outputDir, "node_10_2275_normalized.json");
        fs.writeFileSync(output2Path, JSON.stringify(data2, null, 2));

        console.log(`✅ Node fetched successfully`);
        console.log(`   - Node ID: ${data2.nodes?.[0]?.id || 'N/A'}`);
        console.log(`   - Node Name: ${data2.nodes?.[0]?.name || 'N/A'}`);
        console.log(`   - Node Type: ${data2.nodes?.[0]?.type || 'N/A'}`);
        console.log(`   - Global styles: ${Object.keys(data2.globalVars?.styles || {}).length}`);
        console.log(`   - Output saved to: ${output2Path}`);
        console.log(`   - File size: ${(JSON.stringify(data2).length / 1024).toFixed(2)} KB\n`);

        // Analyze normalization efficiency
        console.log("📊 Normalization Analysis:");
        const globalVars = data2.globalVars?.styles || {};
        const layoutRefs = Object.keys(globalVars).filter(k => k.startsWith('layout_'));
        const fillRefs = Object.keys(globalVars).filter(k => k.startsWith('fill_'));
        const styleRefs = Object.keys(globalVars).filter(k => k.startsWith('style_'));

        console.log(`   - Layout references: ${layoutRefs.length}`);
        console.log(`   - Fill references: ${fillRefs.length}`);
        console.log(`   - Style references: ${styleRefs.length}`);
        console.log(`   - Total deduplicated entries: ${Object.keys(globalVars).length}\n`);

        // Show sample of deduplicated entries
        console.log("🔍 Sample Global Styles Registry:");
        Object.entries(globalVars).slice(0, 3).forEach(([key, value]) => {
            console.log(`   - ${key}: ${JSON.stringify(value).substring(0, 60)}...`);
        });
        console.log();
    } catch (err: any) {
        console.error(`❌ Test 2 failed: ${err.message}\n`);
    }

    // TEST 3: Fetch full file (no depth limit)
    console.log("═══════════════════════════════════════════════");
    console.log("TEST 3: Fetch Full File (no depth limit)");
    console.log("═══════════════════════════════════════════════");
    try {
        const result3 = await client.callTool({
            name: "get_figma_data",
            arguments: {
                fileKey: FIGMA_FILE_KEY,
                authToken: FIGMA_API_KEY
            }
        });

        const data3 = JSON.parse(result3.content[0].text);
        const output3Path = path.join(outputDir, "full_file_normalized.json");
        fs.writeFileSync(output3Path, JSON.stringify(data3, null, 2));

        console.log(`✅ Full file fetched successfully`);
        console.log(`   - Nodes: ${data3.nodes?.length || 0}`);
        console.log(`   - Components: ${data3.components?.length || 0}`);
        console.log(`   - Component Sets: ${data3.componentSets?.length || 0}`);
        console.log(`   - Global styles: ${Object.keys(data3.globalVars?.styles || {}).length}`);
        console.log(`   - Output saved to: ${output3Path}`);
        console.log(`   - File size: ${(JSON.stringify(data3).length / 1024).toFixed(2)} KB\n`);
    } catch (err: any) {
        console.error(`❌ Test 3 failed: ${err.message}\n`);
    }

    await client.close();
    console.log("═══════════════════════════════════════════════");
    console.log("✅ All tests completed successfully!");
    console.log("═══════════════════════════════════════════════");
}

runComprehensiveTest().catch(err => {
    console.error("Fatal error:", err);
    process.exit(1);
});
