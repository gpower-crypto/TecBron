/**
 * Isolated Test for Component Deduction
 *
 * This script tests the deduction logic in isolation to debug why it's failing.
 */

import * as fs from "fs";
import * as path from "path";
import { EngineAgent } from "../engine/agent.js";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";

const FIGMA_API_BASE = "https://api.figma.com/v1";

async function testDeduction() {
    console.log("=".repeat(80));
    console.log("🧪 ISOLATED DEDUCTION TEST");
    console.log("=".repeat(80));

    const fileKey = "mpUju8jQNgo3YvulsV63mR";
    const frameId = "6:368"; // Navigation frame
    const frameName = "Navigation";

    // 1. Load cached deep data for Navigation
    console.log(`\n📦 Loading cached Figma data for frame: ${frameName} (${frameId})`);
    const cacheDir = path.resolve(process.cwd(), `context-layer/cache/figma-${fileKey}`);
    const nodeCachePath = path.join(cacheDir, `nodes/${frameId.replace(/:/g, '_')}.json`);

    if (!fs.existsSync(nodeCachePath)) {
        console.error(`❌ Cache not found at: ${nodeCachePath}`);
        console.log(`   Run: npx tsx scripts/ingest-figma.ts first`);
        process.exit(1);
    }

    const deepData = JSON.parse(fs.readFileSync(nodeCachePath, "utf-8"));
    const dataSize = JSON.stringify(deepData).length;
    console.log(`✅ Loaded ${(dataSize / 1024).toFixed(2)} KB of Figma data`);

    // 2. Build the deduction prompt (same as orchestrator)
    console.log(`\n📝 Building deduction prompt...`);

    const existingComponents = [
        "- Button (ID: primitive:button)",
        "- Input (ID: primitive:input)",
        "- Card (ID: primitive:card)",
        "- Badge (ID: primitive:badge)",
        "- Separator (ID: primitive:separator)",
        "- Label (ID: primitive:label)"
    ].join("\n");

    const truncatedData = JSON.stringify(deepData).substring(0, 10000);

    const prompt = `
Analyze the deep Figma design data for '${frameName}'.
Deduce the component hierarchy required.

CONTEXT:
- Stack: React + Vite + Tailwind + shadcn/ui
- Existing in Registry:
${existingComponents}

DESIGN DATA:
${truncatedData}

TASK:
1. List needed shadcn/ui primitives.
2. Identify any new reusable components to create.

RETURN JSON ONLY:
{
  "requiredPrimitives": ["button", "input"],
  "newComponents": [
    { "id": "deduced:form", "name": "LoginForm", "elements": ["input", "button"] }
  ]
}
    `;

    console.log(`✅ Prompt built (${prompt.length} characters)`);
    console.log(`   - Figma data truncated to: ${truncatedData.length} chars (from ${dataSize})`);

    // 3. Initialize Engine Agent
    console.log(`\n🤖 Initializing Engine Agent...`);
    const outputDir = path.resolve(process.cwd(), "output");
    const agent = new EngineAgent(outputDir);

    // 4. Run deduction
    console.log(`\n🚀 Running deduction...`);
    console.log(`   (This will take ~5-10 seconds due to rate limiting)`);

    const startTime = Date.now();
    const result = await agent.run(prompt, { fileKey });
    const endTime = Date.now();

    console.log(`\n⏱️  Execution time: ${((endTime - startTime) / 1000).toFixed(2)}s`);

    // 5. Analyze the result
    console.log(`\n📊 RAW AGENT RESPONSE:`);
    console.log("=".repeat(80));
    console.log(result);
    console.log("=".repeat(80));

    // 6. Try to parse JSON (same logic as orchestrator)
    console.log(`\n🔍 Attempting to parse JSON...`);

    if (!result) {
        console.error(`❌ Agent returned empty/null result`);
        return;
    }

    try {
        // Try to extract JSON from response
        const jsonMatch = result.match(/\{[\s\S]*\}/);

        if (!jsonMatch) {
            console.error(`❌ No JSON found in response`);
            console.log(`   Response type: ${typeof result}`);
            console.log(`   Response length: ${result.length} characters`);
            return;
        }

        console.log(`✅ Found JSON match`);
        console.log(`   JSON string: ${jsonMatch[0].substring(0, 200)}...`);

        const parsed = JSON.parse(jsonMatch[0]);

        console.log(`\n✅ SUCCESSFULLY PARSED JSON:`);
        console.log(JSON.stringify(parsed, null, 2));

        console.log(`\n📈 Deduction Results:`);
        console.log(`   - Required Primitives: ${parsed.requiredPrimitives?.length || 0}`);
        console.log(`   - New Components: ${parsed.newComponents?.length || 0}`);

        if (parsed.requiredPrimitives?.length > 0) {
            console.log(`\n   Primitives needed:`);
            parsed.requiredPrimitives.forEach((p: string) => console.log(`     - ${p}`));
        }

        if (parsed.newComponents?.length > 0) {
            console.log(`\n   Components to create:`);
            parsed.newComponents.forEach((c: any) => console.log(`     - ${c.name} (${c.id})`));
        }

        console.log(`\n✅ DEDUCTION TEST PASSED!`);

    } catch (e: any) {
        console.error(`\n❌ JSON PARSING FAILED:`);
        console.error(`   Error: ${e.message}`);
        console.log(`\n💡 This is the root cause of the deduction failure.`);
    }
}

// Run the test
testDeduction().catch(error => {
    console.error("\n💥 Test failed with error:");
    console.error(error);
    process.exit(1);
});
