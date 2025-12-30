# Design Data Analysis & Architecture Integration

## Executive Summary

Successfully fetched and analyzed the **Listing** component from the Fashion E-commerce Figma file. The data is now cached locally at `design-data.json` (244 KB) with **135 deduplicated global styles**. This document maps the data structure to Phase 1 (The Architect) of the Universal Conductor architecture.

---

## 1. Design Data Structure Analysis

### 1.1 Top-Level Schema

```json
{
  "name": "Fashion E-commerce Website (Community)",
  "nodes": [...],           // Deep node hierarchy
  "components": {...},      // Component definitions (not shown in current output)
  "componentSets": {...},   // Component variant sets
  "globalVars": {
    "styles": {...}         // 135 deduplicated styles
  }
}
```

### 1.2 Node Hierarchy

The data uses a **deeply nested tree structure**:

```
Listing (10:2275) - Root Frame
├─ Header (INSTANCE: 4:69)
│  ├─ Frame 1 (Promo Banner)
│  │  ├─ Text: "Get early access..."
│  │  ├─ Text: "Sign Up For Texts"
│  │  └─ ArrowRight (INSTANCE)
│  ├─ Frame 1 (Navigation)
│  │  ├─ Tab: Women (INSTANCE, active: off)
│  │  ├─ Tab: Men (INSTANCE, active: on)
│  │  ├─ Tab: About
│  │  └─ Tab: Everworld Stories
│  │  └─ Icons (Search, User, Cart)
│  └─ Frame 1 (Dropdown Menu)
├─ Section (Product Grid + Filters)
│  ├─ Filter Panel
│  │  ├─ "249 Products" header
│  │  ├─ Category Accordion
│  │  └─ Checkboxes (repeated instances)
│  └─ Product Grid
│     └─ Product Items (15+ cards)
└─ Footer (not visible in sample)
```

**Key Observations:**
- **Instance Reuse**: Tabs, Checkboxes, Icons are all `INSTANCE` nodes referencing master components
- **Component IDs**: `componentId` tracks the master (e.g., `"3:16"` for Tab component)
- **Component Variants**: `componentProperties` holds variant state (e.g., `active: on/off`)

### 1.3 Global Styles (Design Tokens)

The `globalVars.styles` object contains **135 deduplicated styles**:

#### Layout Styles (89 total)
```json
"layout_GDNBNG": {
  "mode": "column",
  "alignSelf": "stretch",
  "sizing": {
    "horizontal": "fill",
    "vertical": "hug"
  }
}
```

**Maps to CSS:**
```css
{
  display: flex;
  flex-direction: column;
  align-self: stretch;
  width: 100%;        /* horizontal: fill */
  height: fit-content; /* vertical: hug */
}
```

#### Fill Styles (28 total)
```json
"white": ["#FFFFFF"],
"600": ["#222630"],
"fill_0U6D7M": [{
  "type": "GRADIENT_LINEAR",
  "gradient": "linear-gradient(...)"
}]
```

#### Text Styles
```json
"Text/200 - demi": {
  "fontFamily": "Maison Neue",
  "fontWeight": 600,
  "fontSize": 12,
  "lineHeight": "1.3333em",
  "letterSpacing": "1.6666%"
}
```

### 1.4 Node Properties

Each node has:
- `id`: Figma node ID (e.g., `"10:2275"`, `"I10:2151;3:19"` for instances)
- `name`: Human-readable name
- `type`: Node type (`FRAME`, `INSTANCE`, `TEXT`, `RECTANGLE`, `IMAGE-SVG`)
- `layout`: Reference to global layout style (e.g., `"layout_GDNBNG"`)
- `fills`: Reference to global fill style
- `textStyle`: Reference to global text style (for TEXT nodes)
- `children`: Array of child nodes (recursive)
- `componentId`: Master component ID (for INSTANCE nodes)
- `componentProperties`: Variant overrides

---

## 2. Cache Structure in Context Layer

### 2.1 Current Cache Location

```
context-layer/
├─ cache/
│  ├─ files/
│  │  └─ mpUju8jQNgo3YvulsV63mR.json  # Raw file structure (if cached)
│  └─ nodes/
│     └─ (empty - nodes fetched on-demand)
├─ figma-modules/          # Ported extraction logic
│  ├─ extractors/
│  ├─ transformers/
│  ├─ utils/
│  └─ services/
```

### 2.2 Proposed Cache Enhancement

According to the architecture (Phase 0), we should have:

```
context-layer/cache/figma-{fileKey}/
├─ structure.json       # List of all frames (~10KB)
├─ styles.json          # Global design tokens (~5KB)
└─ nodes/
   └─ {nodeId}.json     # Individual node data (on-demand)
```

**Currently Missing:**
- `structure.json` - breadth-first file overview
- `styles.json` - extracted design tokens
- Organized `nodes/` folder

---

## 3. Phase 1 Architecture Integration

### 3.1 Where We Are: Phase 1 - The Architect

**Goal:** Generate the `master_plan.json`

**According to definitive_architecture.md:**

> Phase 1: The Architect (Agentic - Single Pass)
> **Input to LLM:**
> - `structure.json` (list of 50 frame names)
> - `styles.json` (global tokens)
> - 10 sampled `nodes/{id}.json` (representative frames)

### 3.2 Current Implementation Status

✅ **Completed:**
- Ported Figma extraction modules locally
- Can fetch and simplify any node data
- Successfully extracted Listing component (10:2275)

❌ **Missing for Phase 1:**
1. **File Structure Overview** (`structure.json`)
   - Need to fetch `/files/{fileKey}?depth=2` to get all frame names
   - Currently only have one deep node (Listing)

2. **Design Tokens Extraction** (`styles.json`)
   - Need to normalize `globalVars.styles` into:
     - Colors: `{ "primary": "#222630", "white": "#FFFFFF", ... }`
     - Typography: `{ "h1": {...}, "body": {...} }`
     - Spacing: `[4, 8, 12, 16, 20, ...]`
     - Breakpoints: `{ "mobile": 375, "desktop": 1440 }`

3. **Planner Integration**
   - `conductor/planner.ts` exists but fetches `?depth=2` (breadth-first)
   - Needs to:
     - Extract `structure.json` from breadth fetch
     - Extract `styles.json` from globalVars
     - Sample 10 representative nodes for LLM context

### 3.3 Planner Code Review

```typescript
// conductor/planner.ts (Current Implementation)
async analyze(fileKey: string): Promise<MasterPlan> {
  const simplifiedDesign = await this.fetchAndSimplifyFigmaData(fileKey);
  
  // ✅ Gets normalized data
  // ❌ Gets depth=2 (shallow), not deep nodes
  // ❌ Doesn't extract design tokens properly
  // ❌ Sends entire simplified JSON to LLM (could be huge)
  
  const masterPlan = await this.generatePlanWithLLM(simplifiedDesign, fileKey);
  return masterPlan;
}
```

**The Planner's LLM Prompt:**
```typescript
// Truncates to 30k chars, which is a hack
JSON.stringify(structure, null, 2).substring(0, 30000)
```

This is **inefficient**. We should:
1. Cache `structure.json` (frame list only)
2. Extract `styles.json` separately
3. Sample 10 nodes intelligently
4. Send only those to LLM

---

## 4. Design Data Usage Workflow

### 4.1 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│  Phase 0: Data Ingestion (Missing Implementation)              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Input: Figma File Key (mpUju8jQNgo3YvulsV63mR)                │
│                                                                 │
│  1. Fetch /files/{key}?depth=2                                 │
│     ↓                                                           │
│  2. Extract structure.json (frames list)                       │
│     ↓                                                           │
│  3. Extract styles.json (globalVars → design tokens)           │
│     ↓                                                           │
│  4. Cache to context-layer/cache/figma-{key}/                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────────┐
│  Phase 1: The Architect (Current Planner)                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Input from Cache:                                             │
│  - structure.json                                              │
│  - styles.json                                                 │
│  - Sample 10 nodes (deep fetch using tests/fetch-design.ts)   │
│                                                                 │
│  LLM Prompt:                                                   │
│  "Analyze these 50 frames and extract:                         │
│   - Database schema                                            │
│   - API routes                                                 │
│   - Component registry                                         │
│   - Page routes                                                │
│   - Build order"                                               │
│                                                                 │
│  Output: master_plan.json                                      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────────┐
│  Phases 2-7: Use master_plan.json                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  For each component in master_plan.component_registry:        │
│    1. Fetch nodes/{componentId}.json (using fetch-design.ts)  │
│    2. Send to Engine for code generation                      │
│    3. Update Registry                                          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 Cache Strategy

**On-Demand Fetching:**
- **Structure & Styles**: Fetched once, cached permanently
- **Individual Nodes**: Fetched lazily as needed (not all 50 at once)
- **Deep Node Data**: Only fetched when building that specific component/page

**Cache Invalidation:**
- Manual: User can run `npm run cache:clear`
- Automatic: Check file `lastModified` timestamp vs cached timestamp

---

## 5. Next Steps to Complete Phase 1

### 5.1 Immediate Actions Required

1. **Create Phase 0 Script** (`scripts/ingest-figma.ts`)
   ```typescript
   // Fetch file structure (breadth)
   const fileData = await figmaService.getRawFile(fileKey, 2);
   const simplified = simplifyRawFigmaObject(fileData, allExtractors, { maxDepth: 2 });
   
   // Extract structure
   const structure = {
     name: simplified.name,
     frames: simplified.nodes.map(n => ({
       name: n.name,
       id: n.id,
       type: n.type
     }))
   };
   
   // Extract styles
   const styles = extractDesignTokens(simplified.globalVars);
   
   // Save cache
   saveJson(`cache/figma-${fileKey}/structure.json`, structure);
   saveJson(`cache/figma-${fileKey}/styles.json`, styles);
   ```

2. **Create Design Token Extractor**
   ```typescript
   function extractDesignTokens(globalVars) {
     return {
       colors: extractColors(globalVars.styles),
       typography: extractTypography(globalVars.styles),
       spacing: extractSpacing(globalVars.styles),
       breakpoints: inferBreakpoints(globalVars.styles)
     };
   }
   ```

3. **Update Planner to Use Cache**
   ```typescript
   async analyze(fileKey: string): Promise<MasterPlan> {
     // Load from cache
     const structure = loadJson(`cache/figma-${fileKey}/structure.json`);
     const styles = loadJson(`cache/figma-${fileKey}/styles.json`);
     
     // Sample 10 representative nodes
     const sampleIds = intelligentSample(structure.frames, 10);
     const samples = await Promise.all(
       sampleIds.map(id => this.fetchNode(fileKey, id))
     );
     
     // Build minimal LLM context
     const context = {
       frameList: structure.frames.map(f => f.name),
       designTokens: styles,
       sampleNodes: samples
     };
     
     return await this.generatePlanWithLLM(context, fileKey);
   }
   ```

### 5.2 Design Token Extraction Logic

From the current `design-data.json`, we can extract:

**Colors:**
```json
{
  "white": "#FFFFFF",
  "500": "#...",  
  "600": "#222630",
  "Red": "#D0021B"
}
```

**Typography:**
```json
{
  "Text/100": { "fontSize": 10, "fontWeight": 400, ... },
  "Text/200": { "fontSize": 12, "fontWeight": 400, ... },
  "Text/200 - demi": { "fontSize": 12, "fontWeight": 600, ... },
  "Text/300": { "fontSize": 14, "fontWeight": 400, ... },
  "Text/400 - demi": { "fontSize": 16, "fontWeight": 600, ... }
}
```

**Spacing** (inferred from layout gaps/padding):
```json
[0, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, ...]
```

---

## 6. Summary

### Current Status

| Component | Status | Location |
|-----------|--------|----------|
| **Figma Modules** | ✅ Ported | `context-layer/figma-modules/` |
| **Fetch Script** | ✅ Working | `tests/fetch-design.ts` |
| **Design Data** | ✅ Cached | `design-data.json` (244 KB, 135 styles) |
| **Phase 0 Ingest** | ❌ Missing | Need `scripts/ingest-figma.ts` |
| **Cache Structure** | ❌ Missing | Need `cache/figma-{key}/structure.json` + `styles.json` |
| **Planner** | ⚠️ Incomplete | Exists but doesn't use proper cache |

### Architectural Alignment

We are **between Phase 0 and Phase 1**:
- ✅ Can fetch any node data (deep)
- ✅ Can simplify and deduplicate
- ❌ Haven't created the MCP-style cache structure
- ❌ Haven't built the design token extraction pipeline
- ⚠️ Planner exists but needs cache integration

### Recommended Next Step

**Build the Phase 0 Ingestion Pipeline:**
1. Create `scripts/ingest-figma.ts` to populate cache
2. Run it on the Fashion E-commerce file
3. Update `conductor/planner.ts` to read from cache
4. Test Phase 1 (master_plan.json generation)

This will complete the data layer and enable the Architect phase.

---

**Files Created:**
- ✅ `design-data.json` - Deep node data (Listing component)
- ✅ `tests/fetch-design.ts` - Reusable fetch script
- ❌ `cache/figma-{key}/structure.json` - Pending
- ❌ `cache/figma-{key}/styles.json` - Pending
- ❌ `scripts/ingest-figma.ts` - Pending
