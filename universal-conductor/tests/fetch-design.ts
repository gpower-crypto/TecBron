
import { FigmaService } from "../context-layer/figma-modules/services/figma.js";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config();

const FILE_KEY = "mpUju8jQNgo3YvulsV63mR";
const NODE_ID = "10:2275"; // Listing Component

async function main() {
    const apiKey = process.env.FIGMA_API_KEY;
    if (!apiKey) {
        console.error("❌ FIGMA_API_KEY is missing in .env");
        process.exit(1);
    }

    console.log("🔌 Initializing Figma Service...");
    // Initialize service (matching the constructor signature)
    const figmaService = new FigmaService({
        figmaApiKey: apiKey,
        // Optional: caching behavior if supported by the ported service
    });

    console.log(`📥 Fetching Node ${NODE_ID} from File ${FILE_KEY}...`);

    try {
        // 1. Get Raw Data (Deep Fetch)
        // The ported service likely has getRawNode
        const rawData = await figmaService.getRawNode(FILE_KEY, NODE_ID);

        console.log("✨ Simplifying Data...");
        // 2. Simplify
        const simplified = simplifyRawFigmaObject(rawData, allExtractors);

        // 3. Save
        const outputPath = path.resolve(process.cwd(), "design-data.json");
        fs.writeFileSync(outputPath, JSON.stringify(simplified, null, 2));

        console.log("\n✅ Done!");
        console.log(`📄 Saved to: ${outputPath}`);

        // Quick Stats
        const nodeCount = simplified.nodes.length; // Top level nodes
        // recursive count?
        const styleCount = Object.keys(simplified.globalVars?.styles || {}).length;
        console.log(`📊 Stats: ${styleCount} Global Styles`);

    } catch (error) {
        console.error("❌ Error:", error);
    }
}

main();
