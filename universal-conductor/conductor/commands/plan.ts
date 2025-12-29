/**
 * Plan Command
 * Analyzes Figma design and generates master_plan.json
 */

import * as fs from "fs";
import { Planner } from "../planner.js";

interface PlanOptions {
    figmaUrl: string;
    output: string;
}

export async function planCommand(options: PlanOptions) {
    console.log("🏗️  Universal Conductor - Planning Phase\n");

    // Extract file key from URL
    const fileKey = extractFileKey(options.figmaUrl);

    if (!fileKey) {
        console.error("❌ Invalid Figma URL. Expected format: https://www.figma.com/file/<FILE_KEY>/...");
        process.exit(1);
    }

    console.log("📋 Analyzing Figma file: " + fileKey);

    // Initialize planner
    const planner = new Planner();

    try {
        // Generate master plan
        const masterPlan = await planner.analyze(fileKey);

        // Save to file
        fs.writeFileSync(options.output, JSON.stringify(masterPlan, null, 2), "utf-8");

        console.log("\n✅ Master plan created: " + options.output);
        console.log("\n📊 Summary:");
        console.log("  - Components: " + masterPlan.components.length);
        console.log("  - Pages: " + masterPlan.pages.length);
        console.log("  - Database Tables: " + Object.keys(masterPlan.database_schema || {}).length);

        console.log("\n⚠️  APPROVAL REQUIRED");
        console.log("Please review " + options.output + " before proceeding to build.");
        console.log("\nNext step: universal-conductor build --plan " + options.output);

    } catch (error) {
        console.error("❌ Planning failed:", error);
        process.exit(1);
    }
}

function extractFileKey(url: string): string | null {
    // Handle both full URLs and raw file keys
    if (!url.includes("/")) {
        return url; // Already a file key
    }

    const match = url.match(/file\/([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
}
