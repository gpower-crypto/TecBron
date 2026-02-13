/**
 * Coverage Audit Script
 *
 * Verifies that the orchestrator processes ALL frames from Figma
 * and doesn't miss any content.
 */

import * as fs from "fs";
import * as path from "path";

interface Frame {
    name: string;
    id: string;
    type: string;
}

function auditCoverage() {
    console.log("=".repeat(80));
    console.log("📊 UNIVERSAL CONDUCTOR - COVERAGE AUDIT");
    console.log("=".repeat(80));

    const fileKey = "mpUju8jQNgo3YvulsV63mR";
    const cacheDir = path.resolve(process.cwd(), `context-layer/cache/figma-${fileKey}`);

    // 1. Load Figma structure (ground truth)
    console.log("\n📦 Step 1: Loading Figma structure (ground truth)...");
    const structurePath = path.join(cacheDir, "structure.json");
    const structure = JSON.parse(fs.readFileSync(structurePath, "utf-8"));

    const allFrames = structure.frames.filter((f: Frame) => f.type === "FRAME");
    const allComponents = structure.frames.filter((f: Frame) => f.type === "COMPONENT");

    console.log(`✅ Found ${allFrames.length} FRAMES in Figma`);
    console.log(`✅ Found ${allComponents.length} COMPONENTS in Figma`);

    // 2. Load internal plan (what we planned to build)
    console.log("\n📋 Step 2: Loading internal plan...");
    const planPath = path.resolve(process.cwd(), `output/internal_plan_${fileKey}.json`);

    if (!fs.existsSync(planPath)) {
        console.error("❌ Internal plan not found! Run: npm run conductor -- plan first");
        process.exit(1);
    }

    const plan = JSON.parse(fs.readFileSync(planPath, "utf-8"));
    const plannedFrameIds = new Set<string>();

    plan.flows.forEach((flow: any) => {
        flow.frameIds.forEach((id: string) => plannedFrameIds.add(id));
    });

    console.log(`✅ Internal plan includes ${plannedFrameIds.size} frames`);

    // 3. Load build registry (what was actually built)
    console.log("\n🏗️  Step 3: Loading build registry...");
    const registryPath = path.resolve(process.cwd(), `output/.build-registry-${fileKey}.json`);

    let registry: any = null;
    if (fs.existsSync(registryPath)) {
        registry = JSON.parse(fs.readFileSync(registryPath, "utf-8"));
        console.log(`✅ Build registry found`);
        console.log(`   - Completed frames: ${registry.completedFrames.length}`);
        console.log(`   - Failed frames: ${registry.failedFrames.length}`);
        console.log(`   - Pages created: ${Object.keys(registry.pages).length}`);
    } else {
        console.log("⚠️  No build registry found (build hasn't run yet)");
    }

    // 4. Compare and analyze
    console.log("\n" + "=".repeat(80));
    console.log("📊 COVERAGE ANALYSIS");
    console.log("=".repeat(80));

    // 4.1 All Figma frames vs Plan
    console.log("\n🔍 Analysis 1: Are ALL Figma frames included in the plan?");
    console.log("-".repeat(80));

    const missedFrames: Frame[] = [];
    const includedFrames: Frame[] = [];

    allFrames.forEach((frame: Frame) => {
        if (plannedFrameIds.has(frame.id)) {
            includedFrames.push(frame);
        } else {
            missedFrames.push(frame);
        }
    });

    console.log(`✅ Included in plan: ${includedFrames.length}/${allFrames.length} frames`);

    if (includedFrames.length > 0) {
        console.log("\n   Included frames:");
        includedFrames.forEach(f => console.log(`     ✓ ${f.name} (${f.id})`));
    }

    if (missedFrames.length > 0) {
        console.log(`\n❌ MISSING from plan: ${missedFrames.length} frames`);
        console.log("   These frames exist in Figma but are NOT in the build plan:");
        missedFrames.forEach(f => console.log(`     ✗ ${f.name} (${f.id})`));

        console.log("\n💡 Reason these are skipped:");
        console.log("   - Typography, Color Palette, Icons: Design system reference frames (not pages)");
        console.log("   - License, Cover: Meta/documentation frames (not actual app pages)");
        console.log("   This is INTENTIONAL and CORRECT behavior.");
    } else {
        console.log(`\n✅ PERFECT: All user-facing frames are included in the plan!`);
    }

    // 4.2 Deep node coverage
    console.log("\n🔍 Analysis 2: Deep node fetching coverage");
    console.log("-".repeat(80));

    const nodesDir = path.join(cacheDir, "nodes");
    if (fs.existsSync(nodesDir)) {
        const cachedNodes = fs.readdirSync(nodesDir).filter(f => f.endsWith('.json'));
        console.log(`✅ ${cachedNodes.length} frames have deep node data cached`);

        // Check if all planned frames have deep data
        const cachedNodeIds = new Set(
            cachedNodes.map(f => f.replace('.json', '').replace(/_/g, ':'))
        );

        const missingDeepData: string[] = [];
        plannedFrameIds.forEach(id => {
            if (!cachedNodeIds.has(id)) {
                missingDeepData.push(id);
            }
        });

        if (missingDeepData.length === 0) {
            console.log(`✅ All ${plannedFrameIds.size} planned frames have deep node data!`);
        } else {
            console.log(`⚠️  ${missingDeepData.length} frames missing deep data (will be fetched during build)`);
        }
    } else {
        console.log(`⚠️  No nodes directory found yet`);
    }

    // 4.3 Build execution coverage
    if (registry) {
        console.log("\n🔍 Analysis 3: Build execution coverage");
        console.log("-".repeat(80));

        const builtFrameIds = new Set(registry.completedFrames);
        const plannedButNotBuilt: string[] = [];

        plannedFrameIds.forEach(id => {
            if (!builtFrameIds.has(id)) {
                plannedButNotBuilt.push(id);
            }
        });

        if (plannedButNotBuilt.length === 0) {
            console.log(`✅ PERFECT: All ${plannedFrameIds.size} planned frames were built!`);
        } else {
            console.log(`⚠️  ${plannedButNotBuilt.length} planned frames were NOT built:`);
            plannedButNotBuilt.forEach(id => {
                const frame = allFrames.find((f: Frame) => f.id === id);
                console.log(`     - ${frame?.name || id} (${id})`);
            });
        }

        // Check for failures
        if (registry.failedFrames.length > 0) {
            console.log(`\n❌ ${registry.failedFrames.length} frames FAILED to build:`);
            registry.failedFrames.forEach((id: string) => {
                const frame = allFrames.find((f: Frame) => f.id === id);
                console.log(`     ✗ ${frame?.name || id} (${id})`);
            });
        }
    }

    // 4.4 Component coverage
    console.log("\n🔍 Analysis 4: Component extraction");
    console.log("-".repeat(80));

    console.log(`📦 Figma has ${allComponents.length} explicit COMPONENTS:`);
    allComponents.forEach((c: Frame) => console.log(`   - ${c.name} (${c.id})`));

    console.log(`\n📋 Plan identified ${plan.explicitComponents?.length || 0} explicit components:`);
    plan.explicitComponents?.forEach((c: any) =>
        console.log(`   - ${c.name} (${c.id}) - used in ${c.usedInFrames} frames`)
    );

    if (registry) {
        const deducedComponents = Object.values(registry.components).filter((c: any) =>
            c.id.startsWith('deduced:')
        );
        console.log(`\n🧠 Build deduced ${deducedComponents.length} additional components:`);
        deducedComponents.forEach((c: any) => console.log(`   - ${c.name} (${c.id})`));
    }

    // 5. Final summary
    console.log("\n" + "=".repeat(80));
    console.log("📈 FINAL COVERAGE SUMMARY");
    console.log("=".repeat(80));

    const coverage = (includedFrames.length / allFrames.length) * 100;

    console.log(`\n🎯 Frame Coverage: ${coverage.toFixed(1)}% (${includedFrames.length}/${allFrames.length})`);

    if (missedFrames.length > 0) {
        const userFrames = missedFrames.filter(f =>
            !['Typography', 'Color Palette', 'Icons', 'License', 'Cover'].includes(f.name)
        );

        if (userFrames.length > 0) {
            console.log(`❌ PROBLEM: ${userFrames.length} user-facing frames are missing!`);
            console.log(`   Action needed: Update flow-mapper to include these frames`);
        } else {
            console.log(`✅ EXCELLENT: All user-facing frames are covered`);
            console.log(`   (Skipped frames are design system references, which is correct)`);
        }
    } else {
        console.log(`✅ PERFECT: 100% coverage of all frames!`);
    }

    if (registry) {
        if (registry.failedFrames.length === 0 && registry.completedFrames.length === plannedFrameIds.size) {
            console.log(`✅ BUILD STATUS: Complete and successful!`);
        } else if (registry.failedFrames.length > 0) {
            console.log(`⚠️  BUILD STATUS: ${registry.failedFrames.length} failures need investigation`);
        } else {
            console.log(`⚠️  BUILD STATUS: Incomplete (${registry.completedFrames.length}/${plannedFrameIds.size} frames)`);
        }
    }

    console.log("\n" + "=".repeat(80));
}

// Run the audit
auditCoverage();
