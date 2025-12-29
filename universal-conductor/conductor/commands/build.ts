/**
 * Build Command
 * Executes the build using the master plan
 */

import * as fs from "fs";
import * as readline from "readline";
import { Orchestrator } from "../orchestrator.js";

interface BuildOptions {
    plan: string;
    outputDir: string;
}

export async function buildCommand(options: BuildOptions) {
    console.log("🚀 Universal Conductor - Build Phase\n");

    // Load master plan
    if (!fs.existsSync(options.plan)) {
        console.error("❌ Master plan not found: " + options.plan);
        console.log("Run 'universal-conductor plan' first.");
        process.exit(1);
    }

    const masterPlan = JSON.parse(fs.readFileSync(options.plan, "utf-8"));

    console.log("📋 Loaded master plan");
    console.log("📁 Output directory: " + options.outputDir);

    // Handshake: Approval Gate
    const confirmed = await askForApproval();
    if (!confirmed) {
        console.log("🛑 Build cancelled by user.");
        return;
    }

    // Initialize orchestrator
    const orchestrator = new Orchestrator(masterPlan, options.outputDir);

    try {
        // Execute build
        await orchestrator.execute();

        console.log("\n✅ Build complete!");
        console.log("📁 Generated code in: " + options.outputDir);

    } catch (error) {
        console.error("❌ Build failed:", error);
        process.exit(1);
    }
}

async function askForApproval(): Promise<boolean> {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    return new Promise((resolve) => {
        rl.question("\n⚠️  HAS THIS MASTER PLAN BEEN REVIEWED AND APPROVED? (y/n): ", (answer) => {
            rl.close();
            resolve(answer.toLowerCase() === "y" || answer.toLowerCase() === "yes");
        });
    });
}
