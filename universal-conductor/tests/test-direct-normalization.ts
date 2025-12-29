/**
 * Direct test of Figma data normalization
 * Bypasses MCP to directly test the extraction logic
 */

import { simplifyRawFigmaObject, allExtractors, collapseSvgContainers } from "figma-developer-mcp";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config();

const FIGMA_FILE_KEY = "mpUju8jQNgo3YvulsV63mR";
const FIGMA_NODE_ID = "10:2275"; // The "Listing" node
const FIGMA_API_KEY = process.env.FIGMA_API_KEY;
const API_BASE = "https://api.figma.com/v1";

async function fetchFigmaData(endpoint: string) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
        headers: { "X-Figma-Token": FIGMA_API_KEY! }
    });
    if (!res.ok) throw new Error(`Figma API Error: ${res.status}`);
    return res.json();
}

async function runDirectTest() {
    console.log("═══════════════════════════════════════════════");
    console.log("  DIRECT FIGMA DATA NORMALIZATION TEST");
    console.log("═══════════════════════════════════════════════\n");

    if (!FIGMA_API_KEY) {
        console.error("❌ FIGMA_API_KEY not found in .env");
        process.exit(1);
    }

    const outputDir = path.join(process.cwd(), "tests", "outputs");
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    // TEST 1: Fetch specific node and normalize
    console.log("TEST 1: Fetching node 10:2275 from Figma API...");
    const rawNodeData = await fetchFigmaData(`/files/${FIGMA_FILE_KEY}/nodes?ids=${FIGMA_NODE_ID}`);

    console.log("✅ Raw data fetched");
    console.log(`   Raw JSON size: ${(JSON.stringify(rawNodeData).length / 1024).toFixed(2)} KB\n`);

    // Save raw data for comparison
    const rawPath = path.join(outputDir, "raw_figma_node.json");
    fs.writeFileSync(rawPath, JSON.stringify(rawNodeData, null, 2));
    console.log(`📝 Raw data saved to: ${rawPath}\n`);

    // Apply normalization
    console.log("🔧 Applying simplifyRawFigmaObject with normalization...");
    const simplified = simplifyRawFigmaObject(rawNodeData, allExtractors, {
        afterChildren: collapseSvgContainers
    });

    console.log("✅ Normalization complete!");
    console.log(`   - Nodes: ${simplified.nodes?.length || 0}`);
    console.log(`   - Components: ${simplified.components?.length || 0}`);
    console.log(`   - Component Sets: ${simplified.componentSets?.length || 0}`);
    console.log(`   - Global styles: ${Object.keys(simplified.globalVars?.styles || {}).length}\n`);

    // Format result
    const result = {
        metadata: {
            name: rawNodeData.name,
            fileKey: FIGMA_FILE_KEY,
            nodeId: FIGMA_NODE_ID
        },
        nodes: simplified.nodes,
        components: simplified.components || [],
        componentSets: simplified.componentSets || [],
        globalVars: simplified.globalVars
    };

    const normalizedPath = path.join(outputDir, "normalized_figma_node.json");
    fs.writeFileSync(normalizedPath, JSON.stringify(result, null, 2));

    console.log(`📝 Normalized data saved to: ${normalizedPath}`);
    console.log(`   Normalized JSON size: ${(JSON.stringify(result).length / 1024).toFixed(2)} KB\n`);

    // Calculate optimization ratio
    const rawSize = JSON.stringify(rawNodeData).length;
    const normalizedSize = JSON.stringify(result).length;
    const reduction = ((1 - normalizedSize / rawSize) * 100).toFixed(1);

    console.log("📊 OPTIMIZATION RESULTS:");
    console.log(`   Raw size: ${(rawSize / 1024).toFixed(2)} KB`);
    console.log(`   Normalized size: ${(normalizedSize / 1024).toFixed(2)} KB`);
    console.log(`   Size reduction: ${reduction}%\n`);

    // Analyze global styles registry
    console.log("🔍 GLOBAL STYLES REGISTRY SAMPLE:");
    const globalVars = result.globalVars?.styles || {};
    const entries = Object.entries(globalVars).slice(0, 5);

    entries.forEach(([key, value]) => {
        const valueStr = JSON.stringify(value);
        const display = valueStr.length > 80 ? valueStr.substring(0, 77) + "..." : valueStr;
        console.log(`   ${key}: ${display}`);
    });

    if (Object.keys(globalVars).length > 5) {
        console.log(`   ... and ${Object.keys(globalVars).length - 5} more entries`);
    }

    console.log("\n═══════════════════════════════════════════════");
    console.log("✅ Test completed successfully!");
    console.log("═══════════════════════════════════════════════");
    console.log(`\n📂 Output files:\n   - ${rawPath}\n   - ${normalizedPath}`);
}

runDirectTest().catch(err => {
    console.error("❌ Fatal error:", err);
    process.exit(1);
});
