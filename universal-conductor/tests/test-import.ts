/**
 * Simple test to verify figma-developer-mcp import works
 */

import { simplifyRawFigmaObject, allExtractors } from "figma-developer-mcp";

console.log("✅ Successfully imported figma-developer-mcp");
console.log("📦 Available exports:");
console.log("   - simplifyRawFigmaObject:", typeof simplifyRawFigmaObject);
console.log("   - allExtractors:", Array.isArray(allExtractors) ? `Array(${allExtractors.length})` : typeof allExtractors);

console.log("\n✅ Import test passed!");
