/**
 * Phase 0: Figma Data Ingestion
 * Makes ONLY ONE API call to fetch file structure
 */

import { FigmaService } from "../context-layer/figma-modules/services/figma.js";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";
import { extractDesignTokens } from "../context-layer/figma-modules/extractors/design-tokens.js";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config();

const FILE_KEY = "mpUju8jQNgo3YvulsV63mR";

interface FrameInfo {
    name: string;
    id: string;
    type: string;
}

interface FileStructure {
    name: string;
    fileKey: string;
    lastModified: string;
    frames: FrameInfo[];
}

async function main() {
    const apiKey = process.env.FIGMA_API_KEY;
    if (!apiKey) {
        console.error("❌ FIGMA_API_KEY is missing in .env");
        process.exit(1);
    }

    console.log("🚀 Phase 0: Figma Data Ingestion");
    console.log("================================\n");

    // Initialize service
    const figmaService = new FigmaService({
        figmaApiKey: apiKey,
        figmaOAuthToken: '',
        useOAuth: false,
    });

    try {
        // ============================================================
        // SINGLE API CALL - This is the ONLY API call in Phase 0
        // ============================================================
        console.log("📡 API CALL #1 (ONLY CALL)");
        console.log("─────────────────────────");
        console.log(`   Endpoint: GET /v1/files/${FILE_KEY}?depth=3`);
        console.log(`   Purpose: Fetch file structure with frames (breadth-first)`);
        console.log(`   Depth: 3 levels (to get frames inside pages)`);
        console.log(`   Expected: List of ALL frames + design tokens\n`);

        console.log("⏳ Making API call...");
        const startTime = Date.now();

        const rawFileData = await figmaService.getRawFile(FILE_KEY, 3);

        const duration = Date.now() - startTime;
        console.log(`✅ API call completed in ${duration}ms`);
        console.log(`   ✓ No additional API calls will be made in Phase 0\n`);
        // ============================================================

        console.log("✨ Step 2: Simplifying and normalizing...");
        const simplified = simplifyRawFigmaObject(rawFileData, allExtractors, {
            maxDepth: 3
        });

        // Step 2: Extract structure.json - Get actual frames from pages
        console.log("📝 Step 3: Extracting frame structure...");

        // Find the Template page (0:1) and extract its frames
        const allFrames: FrameInfo[] = [];

        for (const page of simplified.nodes) {
            if (page.children && Array.isArray(page.children)) {
                // Get all frames from this page
                for (const frame of page.children) {
                    if (frame.type === "FRAME" || frame.type === "COMPONENT" || frame.type === "INSTANCE") {
                        allFrames.push({
                            name: frame.name,
                            id: frame.id,
                            type: frame.type,
                        });
                    }
                }
            }
        }

        const structure: FileStructure = {
            name: simplified.name,
            fileKey: FILE_KEY,
            lastModified: new Date().toISOString(),
            frames: allFrames,
        };

        console.log(`   Found ${structure.frames.length} frames across ${simplified.nodes.length} pages:`);
        structure.frames.forEach((frame, i) => {
            console.log(`   ${i + 1}. ${frame.name} (${frame.id})`);
        });

        // Step 3: Extract design tokens
        console.log("\n🎨 Step 4: Extracting design tokens...");
        const designTokens = extractDesignTokens(simplified.globalVars);

        console.log(`   - Colors: ${Object.keys(designTokens.colors).length}`);
        console.log(`   - Typography: ${Object.keys(designTokens.typography).length}`);
        console.log(`   - Spacing: ${designTokens.spacing.length} values`);
        console.log(`   - Breakpoints:`, designTokens.breakpoints);

        // Step 4: Create cache directory structure
        console.log("\n📁 Step 5: Creating cache directory...");
        const cacheDir = path.resolve(process.cwd(), `context-layer/cache/figma-${FILE_KEY}`);
        const nodesDir = path.join(cacheDir, "nodes");

        if (!fs.existsSync(cacheDir)) {
            fs.mkdirSync(cacheDir, { recursive: true });
        }
        if (!fs.existsSync(nodesDir)) {
            fs.mkdirSync(nodesDir, { recursive: true });
        }

        // Step 5: Save cache files
        console.log("💾 Step 6: Saving cache files...");

        const structurePath = path.join(cacheDir, "structure.json");
        const stylesPath = path.join(cacheDir, "styles.json");
        const fullDataPath = path.join(cacheDir, "full-simplified-data.json");

        fs.writeFileSync(structurePath, JSON.stringify(structure, null, 2));
        fs.writeFileSync(stylesPath, JSON.stringify(designTokens, null, 2));
        fs.writeFileSync(fullDataPath, JSON.stringify(simplified, null, 2));

        console.log(`   ✅ Saved: ${structurePath}`);
        console.log(`   ✅ Saved: ${stylesPath}`);
        console.log(`   ✅ Saved: ${fullDataPath} (for inspection)`);

        // NEW: Generate SKELETON for planning (lean JSON)
        const { simplifiedToSkeleton } = await import("../context-layer/figma-modules/extractors/skeleton-extractor.js");
        const skeleton = simplifiedToSkeleton(simplified, 3);
        const skeletonPath = path.join(cacheDir, "skeleton.json");
        fs.writeFileSync(skeletonPath, JSON.stringify(skeleton, null, 2));
        const skeletonSizeKB = (fs.statSync(skeletonPath).size / 1024).toFixed(1);
        console.log(`   ✅ Saved: ${skeletonPath} (${skeletonSizeKB} KB - for planning)`);

        // Summary
        console.log("\n✅ Ingestion Complete!");
        console.log("======================");
        console.log(`Cache Location: ${cacheDir}`);
        console.log(`Files Created:`);
        console.log(`  - structure.json (${(fs.statSync(structurePath).size / 1024).toFixed(2)} KB)`);
        console.log(`  - styles.json (${(fs.statSync(stylesPath).size / 1024).toFixed(2)} KB)`);
        console.log(`  - full-simplified-data.json (${(fs.statSync(fullDataPath).size / 1024).toFixed(2)} KB)`);
        console.log(`  - nodes/ (on-demand fetch directory)`);

        console.log(`\n📊 API Call Summary:`);
        console.log(`   Total API calls made: 1`);
        console.log(`   Endpoint: GET /files/${FILE_KEY}?depth=2`);
        console.log(`\n📊 Next Step: Run the Planner to generate master_plan.json`);

    } catch (error) {
        console.error("\n❌ Error:", error);
        console.error("\n💡 Tip: If you see '429 Too Many Requests', wait 30-60 minutes and retry.");
        process.exit(1);
    }
}

main();
