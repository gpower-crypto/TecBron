# Figma MCP Integration: Complete Technical Guide

## Executive Summary

This document provides a comprehensive overview of how **Figma Context MCP** (Model Context Protocol) has been integrated into the Universal Conductor architecture. We ported the core extraction logic locally to gain full control over the Figma data pipeline while maintaining the battle-tested functionality of the open-source library.

---

## Table of Contents

1. [What is Figma Context MCP?](#1-what-is-figma-context-mcp)
2. [Why We Ported It](#2-why-we-ported-it)
3. [Porting Strategy](#3-porting-strategy)
4. [Module Architecture](#4-module-architecture)
5. [Features & Capabilities](#5-features--capabilities)
6. [How We Use It](#6-how-we-use-it)
7. [Future Usage Patterns](#7-future-usage-patterns)

---

## 1. What is Figma Context MCP?

### Origin & Purpose

**Figma Context MCP** (now branded as **Framelink MCP**) is an open-source Model Context Protocol server that:
- Fetches data from the Figma API
- Simplifies raw Figma JSON (reduces size by ~95%)
- Provides structured, normalized design data optimized for LLMs
- Deduplicates styles, extracts layout semantics, and removes unnecessary data

**GitHub**: [GLips/Figma-Context-MCP](https://github.com/GLips/Figma-Context-MCP)  
**NPM**: `figma-developer-mcp` (version 0.6.4)

### How It's Meant to Be Used

**Standard MCP Server Setup** (Original Intent):
```json
{
  "mcpServers": {
    "Framelink MCP for Figma": {
      "command": "npx",
      "args": ["-y", "figma-developer-mcp", "--figma-api-key=YOUR-KEY", "--stdio"]
    }
  }
}
```

This spins up an MCP server that:
1. Runs as a separate process
2. Communicates via stdio/HTTP
3. Provides `get_figma_data` tool to LLMs
4. Acts as a "Context Provider" for AI coding assistants like Cursor

---

## 2. Why We Ported It

### The Problem with MCP Server Approach

For the Universal Conductor architecture, we needed:
1. **Deterministic Control** - MCP servers are stateless; we need state management
2. **Custom Caching** - Organize data by phase (Phase 0, Phase 1)
3. **Token Extraction** - Build design system tokens, not just raw data
4. **Batch Operations** - Fetch 10 nodes in parallel, cache intelligently
5. **No Server Overhead** - Direct library usage, no IPC/HTTP
6. **Customization** - Add extractors for our specific needs

### The Decision

Instead of running the MCP server as a black box:
- ✅ **Port the core library code** (`src/extractors`, `src/services`, etc.)
- ✅ **Use it as a direct library** (import functions, not run server)
- ✅ **Extend with custom logic** (design tokens, caching, sampling)
- ❌ **Skip the MCP server layer** (we are the orchestrator, not the client)

---

## 3. Porting Strategy

### What Was Ported

From `external/Figma-Context-MCP/src/` to `context-layer/figma-modules/`:

```
Source: external/Figma-Context-MCP/src/
├─ extractors/     → context-layer/figma-modules/extractors/
├─ transformers/   → context-layer/figma-modules/transformers/
├─ utils/          → context-layer/figma-modules/utils/
└─ services/       → context-layer/figma-modules/services/

NOT Ported:
├─ mcp/            (MCP server logic - not needed)
├─ bin.ts          (Server entry point - not needed)
├─ server.ts       (HTTP server - not needed)
```

### Dependency Management

**Removed from project:**
```json
// Before
"figma-developer-mcp": "^0.6.4"  // npm package

// After
// No npm dependency - using local ported code
```

**Added runtime dependencies:**
```json
"remeda": "^2.20.1",       // Functional utilities
"js-yaml": "^4.1.0",       // YAML parsing (for config)
"sharp": "^0.34.3",        // Image processing
"cross-env": "^7.0.3"      // Environment variables
```

### Import Path Updates

**Before (npm package):**
```typescript
import { simplifyRawFigmaObject, allExtractors } from "figma-developer-mcp";
```

**After (local modules):**
```typescript
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";
import { FigmaService } from "../context-layer/figma-modules/services/figma.js";
```

### Configuration (`tsconfig.json`)

Added path alias for internal imports:
```json
{
  "compilerOptions": {
    "baseUrl": "./",
    "paths": {
      "~/*": ["./context-layer/figma-modules/*"]
    }
  }
}
```

This allows ported code to use `~/utils/common.js` internally.

---

## 4. Module Architecture

### 4.1 Extractors (`extractors/`)

**Purpose**: Define **what** data to extract from Figma nodes.

#### Core Extractors

| Extractor | Extracts | Use Case |
|-----------|----------|----------|
| `layoutExtractor` | Flexbox layout, sizing, positioning | Structure analysis |
| `textExtractor` | Text content, typography styles | Content extraction |
| `visualsExtractor` | Fills, strokes, effects, opacity, borders | Visual design |
| `componentExtractor` | Component IDs, variant properties | Component mapping |

#### Convenience Combinations

| Combination | Includes | Best For |
|-------------|----------|----------|
| `allExtractors` | All 4 extractors | Complete data (default) |
| `layoutAndText` | Layout + Text | Content planning |
| `contentOnly` | Text only | Copy extraction |
| `visualsOnly` | Visuals only | Design system analysis |
| `layoutOnly` | Layout only | Structure analysis |

#### Custom Extractor Example

```typescript
import type { ExtractorFn } from "~/extractors/types.js";

const accessibilityExtractor: ExtractorFn = (node, result, context) => {
  if (node.name.includes("aria-")) {
    result.ariaLabel = node.name.replace("aria-label=", "");
  }
  if (node.type === "TEXT" && node.fontSize < 12) {
    result.a11yWarning = "Text too small";
  }
};

// Use it
const data = simplifyRawFigmaObject(rawData, [
  ...allExtractors,
  accessibilityExtractor
]);
```

#### Main Function: `simplifyRawFigmaObject`

**Signature:**
```typescript
function simplifyRawFigmaObject(
  apiResponse: GetFileResponse | GetFileNodesResponse,
  extractors: ExtractorFn[],
  options?: {
    maxDepth?: number;
    nodeFilter?: (node: FigmaNode) => boolean;
    afterChildren?: (node, result, children) => SimplifiedNode[];
  }
): SimplifiedDesign
```

**What it does:**
1. Parses raw Figma API response (handles `/files` and `/nodes` formats)
2. Walks node tree recursively
3. Applies extractors to each node
4. Deduplicates styles into `globalVars.styles`
5. Returns normalized, optimized structure

**Output Schema:**
```typescript
interface SimplifiedDesign {
  name: string;                    // File name
  nodes: SimplifiedNode[];         // Top-level frames
  components: Record<string, any>; // Component definitions
  componentSets: Record<string, any>; // Variant sets
  globalVars: {
    styles: Record<string, StyleType>; // Deduplicated styles
  };
}
```

---

### 4.2 Transformers (`transformers/`)

**Purpose**: Convert specific Figma properties into simplified formats.

| File | Transforms | Example |
|------|-----------|---------|
| `layout.ts` | Auto Layout → Flexbox CSS | `mode: "column"`, `gap: "20px"` |
| `style.ts` | Fills/Strokes → CSS colors/gradients | `"#FFFFFF"`, `"linear-gradient(...)"` |
| `text.ts` | Text styles → Typography tokens | `fontFamily`, `fontSize`, `lineHeight` |
| `effects.ts` | Effects → CSS shadows/filters | `box-shadow`, `filter: blur()` |
| `component.ts` | Component data → React-friendly format | `componentId`, `componentProperties` |

**Example (`layout.ts`):**
```typescript
// Figma: layoutMode: "HORIZONTAL", primaryAxisSizingMode: "AUTO"
// Output: { mode: "row", sizing: { horizontal: "hug" } }
```

---

### 4.3 Services (`services/`)

**Purpose**: Handle Figma API communication.

#### FigmaService Class

**Constructor:**
```typescript
const figmaService = new FigmaService({
  figmaApiKey: process.env.FIGMA_API_KEY,
  figmaOAuthToken: '',
  useOAuth: false,
});
```

**Key Methods:**

| Method | Purpose | Returns |
|--------|---------|---------|
| `getRawFile(fileKey, depth)` | Fetch file structure | `GetFileResponse` |
| `getRawNode(fileKey, nodeId, depth)` | Fetch specific node | `GetFileNodesResponse` |
| `getImageFillUrls(fileKey)` | Get image URLs | `Record<imageRef, url>` |
| `getNodeRenderUrls(fileKey, nodeIds, format)` | Get rendered image URLs | `Record<nodeId, url>` |
| `downloadImages(fileKey, localPath, items)` | Download and process images | `ImageProcessingResult[]` |

**Features:**
- ✅ **Retry Logic** - Handles 429 rate limits with exponential backoff
- ✅ **Curl Fallback** - Falls back to curl if fetch fails (proxy issues)
- ✅ **OAuth Support** - Supports both API keys and OAuth tokens
- ✅ **Image Processing** - Downloads, crops, and processes images with Sharp
- ✅ **Logging** - Built-in debug logging

---

### 4.4 Utils (`utils/`)

#### `common.ts`
- `generateVarId(prefix)` - Generate unique style IDs (`layout_ABC123`)
- `isVisible(node)` - Check if node is visible
- `downloadFigmaImage(url, path)` - Download image helper

#### `fetch-with-retry.ts`
- `fetchWithRetry<T>(url, options)` - Fetch with exponential backoff
- Handles 429 rate limits
- Falls back to `curl` on SSL/proxy issues

#### `identity.ts`
Type guards and validators:
- `hasValue(key, obj)` - Type-safe property checking
- `isRectangleCornerRadii(value)` - Type guard for corner radii

#### `image-processing.ts`
- `downloadAndProcessImage()` - Download, crop, resize images
- Uses Sharp for image manipulation
- Returns image dimensions for CSS variables

#### `logger.ts`
- `Logger.log(message)` - Console logging
- `writeLogs(filename, data)` - Debug file logging

---

## 5. Features & Capabilities

### 5.1 Data Normalization

**Problem**: Raw Figma JSON is verbose and redundant.

**Example:**
```json
// Raw Figma (5000+ lines for one component)
{
  "id": "10:2275",
  "name": "Button",
  "layoutMode": "HORIZONTAL",
  "primaryAxisSizingMode": "AUTO",
  "counterAxisSizingMode": "AUTO",
  "paddingLeft": 20,
  "paddingRight": 20,
  "paddingTop": 12,
  "paddingBottom": 12,
  "itemSpacing": 10,
  ...
}
```

**Simplified (100 lines)**:
```json
{
  "id": "10:2275",
  "name": "Button",
  "layout": "layout_ABC123",  // Reference to global style
  ...
}

"globalVars": {
  "styles": {
    "layout_ABC123": {
      "mode": "row",
      "gap": "10px",
      "padding": "12px 20px",
      "sizing": { "horizontal": "hug", "vertical": "hug" }
    }
  }
}
```

**Size Reduction**: ~95% (5 MB → 250 KB typical)

---

### 5.2 Style Deduplication

**How it works:**

1. **Extractor encounters a layout:**
   ```typescript
   const layout = { mode: "column", gap: "20px", ... };
   ```

2. **findOrCreateVar checks globalVars:**
   - If identical layout exists → return existing ID
   - If new → generate ID (`layout_XYZ123`), store, return ID

3. **Node stores reference:**
   ```json
   { "layout": "layout_XYZ123" }
   ```

**Result:**
- 89 layout styles serve 100+ nodes
- Changes propagate automatically
- Smaller payloads for LLMs

---

### 5.3 Flexible Extraction

**Use Case 1: Content Audit**
```typescript
// Extract only text for copy review
const textData = simplifyRawFigmaObject(rawData, [textExtractor]);
```

**Use Case 2: Structure Analysis**
```typescript
// Extract layout at depth 3 for skeleton view
const structure = simplifyRawFigmaObject(rawData, [layoutExtractor], {
  maxDepth: 3
});
```

**Use Case 3: Design System Extraction**
```typescript
// Extract visuals from component library
const designSystem = simplifyRawFigmaObject(rawData, [visualsExtractor], {
  nodeFilter: (node) => node.name.startsWith("DS/")
});
```

---

### 5.4 Image Handling

**Features:**
- Download image fills (JPG, PNG, GIF)
- Render nodes as images (PNG @2x, SVG)
- Crop images based on transform matrices
- Return dimensions for responsive CSS

**Example:**
```typescript
const images = await figmaService.downloadImages(
  fileKey,
  "./assets",
  [
    { imageRef: "abc123", fileName: "hero.jpg", requiresImageDimensions: true },
    { nodeId: "10:200", fileName: "icon.svg" }
  ],
  { pngScale: 2 }
);

// Returns:
// [
//   { filePath: "./assets/hero.jpg", width: 1200, height: 600 },
//   { filePath: "./assets/icon.svg" }
// ]
```

---

## 6. How We Use It

### 6.1 Phase 0: Ingestion

**Script**: `scripts/ingest-figma.ts`

**Usage:**
```typescript
import { FigmaService } from "../context-layer/figma-modules/services/figma.js";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";

// 1. Fetch raw data (breadth-first)
const rawData = await figmaService.getRawFile(fileKey, 2);

// 2. Simplify with extractors
const simplified = simplifyRawFigmaObject(rawData, allExtractors, {
  maxDepth: 2
});

// 3. Extract tokens
const tokens = extractDesignTokens(simplified.globalVars);

// 4. Cache
saveJson("cache/structure.json", { frames: simplified.nodes });
saveJson("cache/styles.json", tokens);
```

---

### 6.2 Phase 1: Planning

**Script**: `conductor/planner.ts`

**Usage:**
```typescript
// 1. Load from cache
const structure = loadCache("cache/figma-{key}/structure.json");
const styles = loadCache("cache/figma-{key}/styles.json");

// 2. Sample nodes intelligently
const sampleIds = intelligentSample(structure.frames, 10);

// 3. Fetch sampled nodes (deep)
const samples = await Promise.all(
  sampleIds.map(id => fetchNode(fileKey, id))
);

// 4. Build LLM context
const context = {
  frameList: structure.frames,
  designTokens: styles,
  sampleNodes: samples
};

// 5. Send to LLM
const masterPlan = await llm.generateContent(buildPrompt(context));
```

**Where extractors are used:**
```typescript
private async fetchNode(fileKey: string, nodeId: string) {
  const rawData = await fetch(`/files/${fileKey}/nodes?ids=${nodeId}`);
  
  // Use extractors to simplify
  return simplifyRawFigmaObject(rawData, allExtractors);
}
```

---

### 6.3 Phases 3-5: Component & Page Building

**Future Usage (Not yet implemented):**

```typescript
// Phase 3: Build custom component
async function buildComponent(componentId: string) {
  // 1. Fetch node data
  const nodeData = await figmaService.getRawNode(fileKey, componentId);
  const simplified = simplifyRawFigmaObject(nodeData, allExtractors);
  
  // 2. Extract images
  const images = await figmaService.downloadImages(
    fileKey,
    "./public/assets",
    extractImageRefs(simplified)
  );
  
  // 3. Build prompt
  const prompt = `Build React component using this Figma data:
${JSON.stringify(simplified)}
Images available: ${images.map(i => i.filePath).join(", ")}`;
  
  // 4. Generate code
  const code = await engine.run(prompt);
  
  return code;
}
```

---

## 7. Future Usage Patterns

### 7.1 Progressive Enhancement

**Scenario**: User iterates on a design in Figma.

**Workflow:**
```typescript
// 1. Detect changes (compare lastModified timestamp)
if (cache.lastModified < figmaFile.lastModified) {
  // 2. Fetch only changed nodes
  const changedNodeIds = detectChanges(cache, figmaFile);
  
  // 3. Update cache selectively
  for (const nodeId of changedNodeIds) {
    const updated = await figmaService.getRawNode(fileKey, nodeId);
    const simplified = simplifyRawFigmaObject(updated, allExtractors);
    updateCache(nodeId, simplified);
  }
}
```

---

### 7.2 Custom Extractors for Domain Logic

**Example: E-commerce Product Cards**

```typescript
const productCardExtractor: ExtractorFn = (node, result, context) => {
  if (node.type === "INSTANCE" && node.name.includes("Product")) {
    // Extract product-specific metadata
    result.productMeta = {
      hasDiscount: node.children.some(c => c.name === "DiscountBadge"),
      hasRating: node.children.some(c => c.name === "StarRating"),
      imageRatio: getImageAspectRatio(node),
    };
  }
};

// Use in Phase 3
const productData = simplifyRawFigmaObject(rawData, [
  ...allExtractors,
  productCardExtractor
]);
```

---

### 7.3 Multi-Framework Support

**Scenario**: Generate for React, Vue, and Svelte.

```typescript
// Phase 5: Generate for multiple frameworks
async function buildPageMultiFramework(pageId: string) {
  // 1. Fetch once
  const designData = await figmaService.getRawNode(fileKey, pageId);
  const simplified = simplifyRawFigmaObject(designData, allExtractors);
  
  // 2. Generate for each framework
  const frameworks = ["react", "vue", "svelte"];
  return await Promise.all(
    frameworks.map(fw => generateCode(simplified, fw))
  );
}
```

---

### 7.4 Design System Sync

**Use Case**: Keep component library in sync with Figma.

```typescript
// Scheduled job
async function syncDesignSystem() {
  // 1. Fetch component library page
  const rawData = await figmaService.getRawFile(componentFileKey, 2);
  
  // 2. Filter to design system nodes
  const dsNodes = simplifyRawFigmaObject(rawData, allExtractors, {
    nodeFilter: (node) => node.name.startsWith("DS/")
  });
  
  // 3. Extract design tokens
  const tokens = extractDesignTokens(dsNodes.globalVars);
  
  // 4. Generate Tailwind config
  generateTailwindConfig(tokens);
  
  // 5. Update component stubs
  for (const component of dsNodes.nodes) {
    updateComponentStub(component);
  }
}
```

---

## 8. Performance Characteristics

### 8.1 Benchmark: Listing Component

| Metric | Value |
|--------|-------|
| **Raw Figma JSON** | 519 KB |
| **Simplified JSON** | 244 KB (-53%) |
| **Structure JSON (depth=2)** | 13.9 KB (-97%) |
| **Styles JSON (tokens)** | 3.5 KB (-99%) |

### 8.2 Deduplication Stats

| Style Type | Unique Styles | Nodes Using Them | Efficiency |
|------------|---------------|------------------|------------|
| Layouts | 89 | 200+ | 2.2x reuse |
| Fills | 28 | 150+ | 5.4x reuse |
| Text | 10 | 100+ | 10x reuse |

---

## 9. Comparison: MCP Server vs. Direct Library

| Aspect | MCP Server (Original) | Direct Library (Our Approach) |
|--------|----------------------|------------------------------|
| **Setup** | Configure in IDE | Import in code |
| **Usage** | LLM calls `get_figma_data` tool | Script calls `simplifyRawFigmaObject()` |
| **Caching** | In-memory (ephemeral) | Persistent filesystem cache |
| **Customization** | Limited (server parameters) | Full (custom extractors, tokens) |
| **State** | Stateless | Stateful (registry, checkpoints) |
| **Batch Operations** | One node at a time | Parallel fetches, intelligent sampling |
| **Overhead** | IPC/HTTP | Direct function calls |
| **Best For** | One-shot design implementation | Multi-phase fullstack generation |

---

## 10. Key Takeaways

### What We Gained by Porting

1. **Full Control** - No black box; we understand every transformation
2. **Customization** - Added design token extraction, intelligent sampling
3. **Performance** - Direct library calls, persistent caching
4. **Flexibility** - Can modify extractors, add domain logic
5. **Integration** - Seamless fit with our Phase 0-7 architecture

### What We Kept from MCP

1. **Core Logic** - Battle-tested extraction & normalization
2. **API Handling** - Retry logic, error handling, OAuth support
3. **Type Safety** - Full TypeScript definitions from `@figma/rest-api-spec`
4. **Image Processing** - Download, crop, resize with Sharp

### What We Added

1. **Design Token Extraction** - `extractDesignTokens()` function
2. **Intelligent Sampling** - Priority-based frame selection
3. **Cache Organization** - Phase-based structure (`structure.json`, `styles.json`, `nodes/`)
4. **Batch Operations** - Parallel node fetching with caching

---

## 11. Files Reference

### Ported Modules
```
context-layer/figma-modules/
├─ extractors/
│  ├─ index.ts              - Main export
│  ├─ built-in.ts           - 4 core extractors + combinations
│  ├─ design-extractor.ts   - simplifyRawFigmaObject() function
│  ├─ node-walker.ts        - Tree traversal logic
│  ├─ types.ts              - TypeScript interfaces
│  └─ design-tokens.ts      - ✨ Custom: Token extraction
├─ transformers/
│  ├─ layout.ts             - Flexbox conversion
│  ├─ style.ts              - Color/gradient parsing
│  ├─ text.ts               - Typography extraction
│  ├─ effects.ts            - Shadows/filters
│  └─ component.ts          - Component metadata
├─ services/
│  └─ figma.ts              - FigmaService class (API wrapper)
└─ utils/
   ├─ common.ts             - Helpers (generateVarId, isVisible)
   ├─ fetch-with-retry.ts   - Resilient HTTP fetching
   ├─ identity.ts           - Type guards
   ├─ image-processing.ts   - Sharp integration
   └─ logger.ts             - Debug logging
```

### Usage in Architecture
```
scripts/
├─ ingest-figma.ts          - Uses: FigmaService, simplifyRawFigmaObject, extractDesignTokens
└─ seed-cache.ts            - Uses: extractDesignTokens

conductor/
└─ planner.ts               - Uses: simplifyRawFigmaObject, FigmaService (via loadCache + fetchNode)

tests/
└─ fetch-design.ts          - Uses: FigmaService, simplifyRawFigmaObject
```

---

## 12. Conclusion

By porting Figma Context MCP instead of using it as an MCP server, we gained:
- ✅ **Ownership** of the data pipeline
- ✅ **Customization** for our specific architecture
- ✅ **Performance** through direct library usage
- ✅ **Flexibility** to extend with domain logic

The ported modules now serve as the **foundation layer** for all Figma data operations in Phase 0-7 of the Universal Conductor.

---

**Status**: ✅ Ported & Integrated  
**Version**: Based on `figma-developer-mcp@0.6.4`  
**Maintenance**: Owned by universal-conductor project
