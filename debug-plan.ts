
import { FlowMapper } from './conductor/flow-mapper.js';
import { PlanWriter } from './conductor/plan-writer.js';
import { readFileSync } from 'fs';
import { resolve } from 'path';

async function main() {
    console.log("🚀 Starting Debug Pipeline...");

    try {
        // 1. Load User Requirements
        const reqPath = resolve(process.cwd(), 'context-layer/cache/user_requirements.json');
        console.log(`📂 Loading requirements from: ${reqPath}`);
        const userRequirements = JSON.parse(readFileSync(reqPath, 'utf-8'));
        console.log("✅ Requirements loaded");

        // 2. Init Mapper
        console.log("🔧 Initializing FlowMapper...");
        const mapper = new FlowMapper();

        // 3. Run Analysis
        const fileKey = 'mpUju8jQNgo3YvulsV63mR';
        const prompt = 'E-commerce fashion website frontend';
        console.log(`🧠 Analyzing Flows for ${fileKey}...`);

        const internalPlan = await mapper.analyze(fileKey, userRequirements, prompt);
        console.log("✅ Flow Analysis Complete!");

        // 4. Run Writer
        console.log("📝 Writing User Plan...");
        const writer = new PlanWriter();
        await writer.generate(fileKey, internalPlan, prompt, userRequirements);
        console.log("✅ Plan Written!");

    } catch (error) {
        console.error("❌ CRITICAL FAILURE:");
        console.error(error);
    }
}

main();
