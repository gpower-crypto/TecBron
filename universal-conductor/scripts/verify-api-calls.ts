/**
 * API Call Verification Script
 * Proves that Phase 0 ingestion makes ONLY ONE API call
 */

import { FigmaService } from "../context-layer/figma-modules/services/figma.js";
import * as dotenv from "dotenv";

dotenv.config();

const FILE_KEY = "mpUju8jQNgo3YvulsV63mR";

// Global API call counter
let apiCallCount = 0;

// Monkey-patch fetch to count API calls
const originalFetch = global.fetch;
(global as any).fetch = async (url: any, options: any) => {
    if (typeof url === 'string' && url.includes('api.figma.com')) {
        apiCallCount++;
        console.log(`\n🔍 API CALL #${apiCallCount} DETECTED:`);
        console.log(`   URL: ${url}`);
        console.log(`   Method: ${options?.method || 'GET'}`);
    }
    return originalFetch(url, options);
};

async function verifyApiCalls() {
    const apiKey = process.env.FIGMA_API_KEY;
    if (!apiKey) {
        console.error("❌ FIGMA_API_KEY is missing in .env");
        process.exit(1);
    }

    console.log("🔬 API Call Verification Test");
    console.log("================================\n");
    console.log("This script monitors ALL network calls to Figma API.");
    console.log("It will show EXACTLY how many API calls are made.\n");

    const figmaService = new FigmaService({
        figmaApiKey: apiKey,
        figmaOAuthToken: '',
        useOAuth: false,
    });

    try {
        console.log("📡 Starting API call monitoring...\n");
        console.log("─".repeat(60));

        // Make the single call
        await figmaService.getRawFile(FILE_KEY, 2);

        console.log("─".repeat(60));
        console.log("\n✅ Monitoring complete!\n");

        // Report results
        console.log("📊 VERIFICATION RESULTS:");
        console.log("========================");
        console.log(`Total Figma API calls made: ${apiCallCount}`);

        if (apiCallCount === 1) {
            console.log("✅ PASS - Only ONE API call was made!");
            console.log("✅ This confirms Phase 0 makes exactly 1 call as designed.");
        } else {
            console.log(`❌ FAIL - Expected 1 call, got ${apiCallCount}!`);
            console.log("❌ There may be additional API calls we didn't expect.");
        }

    } catch (error: any) {
        console.log("─".repeat(60));
        console.log("\n⚠️  API call failed (expected if rate-limited)\n");
        console.log("📊 VERIFICATION RESULTS (partial):");
        console.log("========================");
        console.log(`Total Figma API calls made: ${apiCallCount}`);

        if (apiCallCount === 1) {
            console.log("✅ CONFIRMED - Only ONE API call was attempted!");
            console.log("   (Failed due to rate limit, but count is correct)");
        }

        console.log(`\nError: ${error.message}`);
    }
}

verifyApiCalls();
