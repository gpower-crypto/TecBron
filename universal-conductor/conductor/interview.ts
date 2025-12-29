/**
 * Conductor Interview (The "Onboarding")
 * 
 * This module runs the interactive interview to generate:
 * 1. product.md (The Features)
 * 2. techstack.md (The Constraints)
 */

import * as readline from "readline";
import * as fs from "fs/promises";
import * as path from "path";

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question: string): Promise<string> {
    return new Promise(resolve => rl.question(`🤖 Conductor: ${question}\n> `, resolve));
}

export async function runSetupInterview() {
    console.log("\n--- CONDUCTOR SETUP ---\n");

    // 1. Project Type
    const projectType = await ask("Is this a (1) New Project or (2) Existing Repo?");

    // 2. Goal
    const goal = await ask("What are we building today? (One sentence pitch)");

    // 3. User Flow
    const userFlow = await ask("Describe the critical user journey (Step 1, Step 2...)");

    // 4. Tech Stack
    const stack = await ask("Any specific tech constraints? (e.g. Next.js, Tailwind, Drizzle)");

    // Generate Artifacts
    const productMd = `# Product Requirements\n\n## Goal\n${goal}\n\n## Core User Flow\n${userFlow}`;
    const techStackMd = `# Technology Stack\n\n## Constraints\n${stack}\n\n## Project Type\n${projectType === '1' ? 'New' : 'Existing'}`;

    // Write to Disk (Simulating the repo root)
    // In a real app, we'd find the git root.
    await fs.writeFile("product.md", productMd);
    await fs.writeFile("techstack.md", techStackMd);

    console.log("\n✅ Generated 'product.md' and 'techstack.md'.");
    console.log("👉 Review them, then run 'conductor build' to start the Engine.");

    rl.close();
}
