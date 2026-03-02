#!/bin/bash

# Universal Conductor - Core Pipeline Cleanup Script
# Removes generated outputs and non-essential files

echo "🧹 Cleaning up branch for core pipeline only..."

# Remove generated output directories
echo "Removing generated output directories..."
rm -rf output-2026-* 2>/dev/null
rm -rf output/build_plan_* 2>/dev/null
rm -rf output/internal_plan_* 2>/dev/null

# Remove web UI (not included in core pipeline)
echo "Removing web UI..."
rm -rf web/ 2>/dev/null

# Remove logs
echo "Removing log files..."
rm -rf logs/ 2>/dev/null

# Remove Claude temp files
echo "Removing Claude temp files..."
rm -rf .claude/ 2>/dev/null

# Remove shared node modules (can be reinstalled)
echo "Removing shared node_modules..."
rm -rf .shared-node-modules/ 2>/dev/null

# Clean context-layer cache (keep structure, remove cached data)
echo "Cleaning context-layer cache..."
rm -rf context-layer/cache/figma-* 2>/dev/null
rm -rf context-layer/cache/files/ 2>/dev/null
rm -rf context-layer/cache/nodes/ 2>/dev/null

# Keep user_requirements.json if it exists
if [ -f "context-layer/cache/user_requirements.json" ]; then
    echo "✓ Keeping user_requirements.json"
fi

echo ""
echo "✅ Cleanup complete!"
echo ""
echo "📦 Essential structure preserved:"
echo "   ├── conductor/          (orchestration layer)"
echo "   ├── engine/             (agent runtime)"  
echo "   ├── context-layer/      (Figma integration)"
echo "   │   └── figma-modules/  (data extractors & transformers)"
echo "   ├── scripts/            (utility tools)"
echo "   ├── docs/               (documentation)"
echo "   └── [root config files]"
echo ""
echo "🚫 Removed:"
echo "   ✗ output-*/             (generated apps)"
echo "   ✗ web/                  (web UI)"
echo "   ✗ logs/                 (log files)"
echo "   ✗ .claude/              (temp files)"
echo "   ✗ .shared-node-modules/ (reinstallable)"
echo "   ✗ cached Figma data     (regeneratable)"
echo ""

