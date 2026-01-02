#!/usr/bin/env node
/**
 * Universal Conductor CLI
 * Simple terminal interface for the agent pipeline
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import { fileURLToPath } from 'url';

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

switch (command) {
    case 'ingest':
        const fileKey = args[0];
        if (!fileKey) {
            console.error('❌ Error: Missing Figma file key');
            console.log('Usage: conductor ingest <figma-file-key>');
            process.exit(1);
        }
        await runCommand(`npx tsx scripts/ingest-figma.ts ${fileKey}`);
        console.log('\n✅ Ingestion complete!');
        console.log(`📂 Check: context-layer/cache/figma-${fileKey}/`);
        break;

    case 'plan':
        const planFileKey = args[0];
        if (!planFileKey) {
            console.error('❌ Error: Missing Figma file key');
            console.log('Usage: conductor plan <figma-file-key>');
            process.exit(1);
        }
        console.log('🔄 Phase 1: Generating plan...');
        await runCommand(`npx tsx -e "
            import { Planner } from './conductor/planner.js';
            const planner = new Planner();
            const plan = await planner.analyze('${planFileKey}');
            const planPath = await planner.saveMasterPlan(plan);
            console.log('✅ Plan saved to:', planPath);
        "`);
        break;

    case 'build':
        console.log('🚧 Phase 2: Build not yet implemented');
        console.log('💡 This will use orchestrator.ts to execute the plan');
        break;

    case 'full':
        const fullFileKey = args[0];
        if (!fullFileKey) {
            console.error('❌ Error: Missing Figma file key');
            console.log('Usage: conductor full <figma-file-key>');
            process.exit(1);
        }
        console.log('🚀 Running full pipeline...\n');

        // Phase 0: Ingest
        console.log('📥 Phase 0: Ingesting Figma...');
        await runCommand(`npx tsx scripts/ingest-figma.ts ${fullFileKey}`);

        // Phase 1: Plan
        console.log('\n🧠 Phase 1: Generating plan...');
        await runCommand(`npx tsx -e "
            import { Planner } from './conductor/planner.js';
            const planner = new Planner();
            const plan = await planner.analyze('${fullFileKey}');
            const planPath = await planner.saveMasterPlan(plan);
            console.log('✅ Plan saved to:', planPath);
        "`);

        console.log('\n🎉 Full pipeline complete!');
        break;

    case 'help':
    default:
        console.log(`
📚 Available Commands:

  conductor ingest <file-key>
    → Phase 0: Fetch and cache Figma design data
    
  conductor plan <file-key>
    → Phase 1: Generate master plan from cached data
    
  conductor build <file-key>
    → Phase 2: Execute the plan (coming soon)
    
  conductor full <file-key>
    → Run complete pipeline (ingest → plan → build)
    
  conductor help
    → Show this help message

Examples:
  conductor ingest mpUju8jQNgo3YvulsV63mR
  conductor full mpUju8jQNgo3YvulsV63mR
`);
        break;
}
