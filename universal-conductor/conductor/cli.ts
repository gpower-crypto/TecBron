#!/usr/bin/env node
/**
 * Universal Conductor CLI
 * Simple terminal interface for the agent pipeline
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { readFileSync, existsSync } from 'fs';
import { config } from 'dotenv';

// Load environment variables
config();

// Phase 1 Components
import { FlowMapper } from './flow-mapper.js';
import { PlanWriter } from './plan-writer.js';

// Phase 2 Components
import { Orchestrator } from './orchestrator.js';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const command = process.argv[2];
const args = process.argv.slice(3);

console.log(`
╔═══════════════════════════════════════╗
║   🎯 Universal Conductor CLI          ║
╚═══════════════════════════════════════╝
`);

async function runCommand(cmd: string, cwd: string = projectRoot) {
    console.log(`\n💻 Running: ${cmd}\n`);
    try {
        const { stdout, stderr } = await execAsync(cmd, { cwd });
        if (stdout) console.log(stdout);
        if (stderr) console.error(stderr);
    } catch (error: any) {
        console.error(`❌ Error: ${error.message}`);
        process.exit(1);
    }
}

async function main() {
    switch (command) {
        case 'ingest':
            const ingestKey = args[0];
            if (!ingestKey) {
                console.error('❌ Error: Missing Figma file key');
                console.log('Usage: conductor ingest <figma-file-key>');
                process.exit(1);
            }
            await runCommand(`npx tsx scripts/ingest-figma.ts ${ingestKey}`);
            console.log('\n✅ Ingestion complete!');
            break;

        case 'plan':
            const planFileKey = args[0];
            const promptIndex = args.indexOf('--prompt');
            const userPrompt = promptIndex !== -1 ? args[promptIndex + 1] : "Web application based on design";

            if (!planFileKey) {
                console.error('❌ Error: Missing Figma file key');
                console.log('Usage: conductor plan <figma-file-key> --prompt "User description"');
                process.exit(1);
            }

            try {
                // 1. Load User Requirements
                const reqPath = path.resolve(process.cwd(), 'context-layer/cache/user_requirements.json');
                if (!existsSync(reqPath)) {
                    throw new Error("Requirements not found. Run Phase 0.5 first (or ensure default requirements exist).");
                }
                const userRequirements = JSON.parse(readFileSync(reqPath, 'utf-8'));

                console.log(`\n🔄 Phase 1: Generating Internal Plan (Flow Mapping) for ${planFileKey}...`);
                const mapper = new FlowMapper();
                const internalPlan = await mapper.analyze(planFileKey, userRequirements);

                console.log('\n📝 Phase 1.5: Writing User Plan...');
                const writer = new PlanWriter();
                await writer.generate(planFileKey, internalPlan, userPrompt, userRequirements);

                console.log('\n✅ Planning Phase Complete!');
            } catch (error) {
                console.error("❌ Planning Failed:", error);
                process.exit(1);
            }
            break;

        case 'build':
            const buildFileKey = args[0];
            if (!buildFileKey) {
                console.error('❌ Error: Missing Figma file key');
                console.log('Usage: conductor build <figma-file-key> [--output <output-dir>]');
                process.exit(1);
            }

            // Check for --output flag to resume from existing build
            const outputIndex = args.indexOf('--output');
            const outputDir = outputIndex !== -1 ? args[outputIndex + 1] : undefined;

            if (outputDir) {
                console.log(`\n🔄 Resuming build from: ${outputDir}`);
            }

            console.log(`\n🚧 Phase 2: Orchestrating Build for ${buildFileKey}...`);
            try {
                const orchestrator = new Orchestrator(buildFileKey, outputDir);
                await orchestrator.execute();
            } catch (error) {
                console.error("❌ Build Failed:", error);
                process.exit(1);
            }
            break;

        case 'full':
            console.log("Full pipeline not yet fully connected. Run steps individually.");
            break;

        case 'help':
        default:
            console.log(`
📚 Available Commands:

  conductor ingest <file-key>
    → Phase 0: Fetch and cache Figma design data

  conductor plan <file-key> --prompt "Description"
    → Phase 1: Generate plans (Direct Execution - Fast & Robust)

  conductor build <file-key> [--output <output-dir>]
    → Phase 2: Execute the build
    → Use --output to resume from an existing build directory

  conductor help
    → Show this help message
`);
            break;
    }
}

main().catch(err => {
    console.error("Fatal Error:", err);
    process.exit(1);
});
