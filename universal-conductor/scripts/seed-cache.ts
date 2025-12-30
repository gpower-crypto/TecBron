/**
 * Seed cache from existing design-data.json
 * Use this when API rate limit is hit
 */

import * as fs from "fs";
import * as path from "path";
import { extractDesignTokens } from "../context-layer/figma-modules/extractors/design-tokens.js";

const FILE_KEY = "mpUju8jQNgo3YvulsV63mR";

async function main() {
    console.log("📦 Seeding Cache from design-data.json");
    console.log("========================================\n");

    // Load existing design-data.json
    const designDataPath = path.resolve(process.cwd(), "design-data.json");

    if (!fs.existsSync(designDataPath)) {
        console.error("❌ design-data.json not found!");
        process.exit(1);
    }

    const designData = JSON.parse(fs.readFileSync(designDataPath, 'utf-8'));

    console.log("✅ Loaded design-data.json");
    console.log(`   Name: ${designData.name}`);
    console.log(`   Nodes: ${designData.nodes?.length || 0}`);

    // Extract design tokens
    console.log("\n🎨 Extracting design tokens...");
    const designTokens = extractDesignTokens(designData.globalVars);

    console.log(`   - Colors: ${Object.keys(designTokens.colors).length}`);
    console.log(`   - Typography: ${Object.keys(designTokens.typography).length}`);
    console.log(`   - Spacing: ${designTokens.spacing.length} values`);
    console.log(`   - Breakpoints:`, designTokens.breakpoints);

    // Create mock structure (since we only have one node)
    // In real scenario, this would come from breadth-first fetch
    const structure = {
        name: designData.name,
        fileKey: FILE_KEY,
        lastModified: new Date().toISOString(),
        frames: [
            {
                name: "Listing",
                id: "10:2275",
                type: "FRAME"
            },
            // Add mock frames to simulate a real file
            { name: "Landing", id: "mock:001", type: "FRAME" },
            { name: "Product Detail", id: "mock:002", type: "FRAME" },
            { name: "Cart", id: "mock:003", type: "FRAME" },
            { name: "Checkout", id: "mock:004", type: "FRAME" },
            { name: "About", id: "mock:005", type: "FRAME" },
            { name: "Contact", id: "mock:006", type: "FRAME" },
            { name: "Blog", id: "mock:007", type: "FRAME" },
            { name: "Profile", id: "mock:008", type: "FRAME" },
            { name: "Settings", id: "mock:009", type: "FRAME" },
        ],
    };

    // Create cache directory
    const cacheDir = path.resolve(process.cwd(), `context-layer/cache/figma-${FILE_KEY}`);
    const nodesDir = path.join(cacheDir, "nodes");

    if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(cacheDir, { recursive: true });
    }
    if (!fs.existsSync(nodesDir)) {
        fs.mkdirSync(nodesDir, { recursive: true });
    }

    // Save structure.json
    const structurePath = path.join(cacheDir, "structure.json");
    fs.writeFileSync(structurePath, JSON.stringify(structure, null, 2));
    console.log(`\n✅ Saved: ${structurePath}`);

    // Save styles.json
    const stylesPath = path.join(cacheDir, "styles.json");
    fs.writeFileSync(stylesPath, JSON.stringify(designTokens, null, 2));
    console.log(`✅ Saved: ${stylesPath}`);

    // Save the Listing node data
    const nodePath = path.join(nodesDir, "10_2275.json");
    fs.writeFileSync(nodePath, JSON.stringify(designData, null, 2));
    console.log(`✅ Saved: ${nodePath}`);

    console.log("\n✅ Cache Seeded Successfully!");
    console.log("==============================");
    console.log(`Cache Location: ${cacheDir}`);
    console.log(`\nNote: Only Listing (10:2275) has real data.`);
    console.log(`Other frames are mocked for demo purposes.`);
    console.log(`\nYou can now run the Planner!`);
}

main();
