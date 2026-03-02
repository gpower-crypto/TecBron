# Phase 0 Deep Dive: Critical Analysis & Gap Assessment

## Executive Summary

**CRITICAL FINDING**: Our current Phase 0 implementation is **INSUFFICIENT** for Phase 1 (Master Plan generation). We have a fundamental gap between what the architecture requires and what we've cached.

---

## Part 1: What Phase 0 SHOULD Be (According to Architecture)

### According to `definitive_architecture.md`:

**Phase 0: Data Ingestion (Deterministic)**
**Goal:** Turn 50MB of raw Figma JSON into indexed, queryable data.

| Step | Action |
|------|--------|
| 0.1 | Fetch **full Figma file JSON** via REST API |
| 0.2 | **Filter**: Strip vector paths, image fills, export settings, plugin data |
| 0.3 | **Index**: Store `structure.json` (list of **ALL frames**) and individual `nodes/{id}.json` |
| 0.4 | **Extract**: Parse `styles.json` (colors, typography, spacing) |

**Expected Output:**
```
/cache/figma-{fileId}/
  structure.json    # List of ALL frame names and IDs (~10KB)
  styles.json       # Global design tokens (~5KB)
  nodes/
    {nodeId}.json   # Individual node data (fetched on-demand)
```

**Key Requirements:**
1. ✅ **Deterministic** (No LLM involved)
2. ✅ **Comprehensive** (ALL frames listed in structure.json)
3. ✅ **Filtere**d (Strip unnecessary data)
4. ✅ **Indexed** (Individual nodes cached separately)

---

### According to `master_architecture.md`:

**Phase 0: The Librarian (Data Ingestion & Filtering)**

> "Filter: Strip vector paths, heavy images, and plugin data from the 50MB Figma JSON."
> "Index: Store the global structure and individual node data in a surgical cache (`/cache/nodes/{id}.json`)."
> "Tools: `get_file_structure`, `get_node_detail`."

**Critical Quote:**
> "Map-Reduce Context: Avoid token overflow by scanning all frames for metadata (Map) but building only one frame at a time (Reduce)."

This means:
- **Map Step** = Get metadata for ALL 50 frames
- **Reduce Step** = Build ONE frame at a time (Phases 3-5)

---

## Part 2: What We ACTUALLY Cached

### Our Cache Structure:

```
context-layer/cache/figma-mpUju8jQNgo3YvulsV63mR/
├─ structure.json (997 bytes)
├─ styles.json (3,557 bytes)
└─ nodes/
   └─ 10_2275.json (244 KB) - Only Listing component
```

### File 1: `structure.json` (997 bytes)

```json
{
  "name": "Fashion E-commerce Website (Community)",
  "fileKey": "mpUju8jQNgo3YvulsV63mR",
  "lastModified": "2025-12-29T16:24:19.577Z",
  "frames": [
    { "name": "Listing", "id": "10:2275", "type": "FRAME" },
    { "name": "Landing", "id": "mock:001", "type": "FRAME" },         // ❌ MOCK
    { "name": "Product Detail", "id": "mock:002", "type": "FRAME" },  // ❌ MOCK
    { "name": "Cart", "id": "mock:003", "type": "FRAME" },            // ❌ MOCK
    { "name": "Checkout", "id": "mock:004", "type": "FRAME" },        // ❌ MOCK
    { "name": "About", "id": "mock:005", "type": "FRAME" },           // ❌ MOCK
    { "name": "Contact", "id": "mock:006", "type": "FRAME" },         // ❌ MOCK
    { "name": "Blog", "id": "mock:007", "type": "FRAME" },            // ❌ MOCK
    { "name": "Profile", "id": "mock:008", "type": "FRAME" },         // ❌ MOCK
    { "name": "Settings", "id": "mock:009", "type": "FRAME" }         // ❌ MOCK
  ]
}
```

**Problems:**
1. ❌ **Only 1 real frame** (`10:2275`) - Actual Figma data
2. ❌ **9 mock frames** (`mock:001` - `mock:009`) - Fabricated for demo
3. ❌ **Missing actual frames** from the real Figma file (Landing, Cart, Product Detail, etc. with real IDs)

---

### File 2: `styles.json` (3.5 KB)

```json
{
  "colors": {
    "100": "#F5F4F4",
    "200": "#DDDBDC",
    ...
    "white": "#FFFFFF",
    "Red": "#D0021B",
    "fill_0U6D7M": "linear-gradient(...)"  // 28 total colors
  },
  "typography": {
    "Text/100": { "fontSize": "10px", ... },
    "Text/200": { "fontSize": "12px", ... },
    ...  // 10 typography styles
  },
  "spacing": [0, 1, 1.33, 2, ... 1400],  // 62 values
  "breakpoints": {
    "mobile": 388,
    "tablet": 768,
    "desktop": 1400
  }
}
```

**Assessment:**
✅ **This is GOOD** - Extracted design tokens are correct
✅ **Properly normalized** - Colors, typography, spacing, breakpoints
✅ **Ready for Tailwind/CSS** - Can be directly used in config generation

**BUT:**
⚠️ This was extracted from **ONLY the Listing component** (10:2275)
❓ Are we missing design tokens from other frames?

---

### File 3: `nodes/10_2275.json` (244 KB)

**Content:** Complete deep tree of the Listing component

**Structure:**
```json
{
  "name": "Fashion E-commerce Website (Community)",
  "nodes": [
    {
      "id": "10:2275",
      "name": "Listing",
      "type": "FRAME",
      "layout": "layout_GDNBNG",  // ← References globalVars
      "fills": "white",
      "children": [ ... 200+ nested nodes ... ]
    }
  ],
  "globalVars": {
    "styles": {
      "layout_GDNBNG": { ... },
      "layout_4W1VE9": { ... },
      ... // 135 deduplicated styles
    }
  }
}
```

**Assessment:**
✅ **Excellent normalization** - 135 deduplicated styles
✅ **Complete component tree** - All nested elements
✅ **Reference-based** - Nodes reference globalVars, not inline duplication

**BUT:**
❌ **ONLY Listing frame** - No data for Landing, Cart, Product Detail, etc.

---

## Part 3: The Critical Gap

### What's Missing for Phase 1?

**Phase 1 Input Requirements** (from `definitive_architecture.md`):

```
Input to LLM:
- structure.json (list of 50 frame names)          ✅ We have this (but 9 are mocked)
- styles.json (global tokens)                      ✅ We have this
- 10 sampled nodes/{id}.json (representative)      ❌ MISSING (only have 1 real node)
```

**The Problem:**

To generate a **Master Plan**, the LLM needs to:
1. **See all page types** - Landing, Product Detail, Cart, Checkout, Profile, etc.
2. **Detect patterns** - "UserCard appears on 3 frames", "ProductCard is repeated 15 times"
3. **Infer database schema** - "There's a Products table (1:N with Reviews)"
4. **Map routes** - "Landing → `/`, Product Detail → `/products/:id`"

**Our Current Data:**
- ✅ We have `styles.json` (good for design system)
- ❌ We DON'T have structure.json with real frame IDs
- ❌ We DON'T have 10 sampled nodes (only 1: Listing)
- ❌ We CAN'T infer database schema from just a Listing page
- ❌ We CAN'T detect component reuse patterns

---

## Part 4: GlobalVars vs Global Styles - THE DEFINITIVE EXPLANATION

### The Confusion

You asked: **"What is globalVars versus the global styles?"**

This is a critical distinction that affects how we understand the data.

---

### Understanding the Terms

#### 1. **`globalVars`** (In Raw Figma Data)

**What it is:**
- A property in the **simplified Figma JSON** output
- Created by the `simplifyRawFigmaObject()` function
- Contains **deduplicated style definitions**

**Location:** Inside `design-data.json` or `nodes/{id}.json`

**Structure:**
```json
{
  "name": "Fashion E-commerce Website",
  "nodes": [ ... ],
  "globalVars": {                    // ← THIS
    "styles": {                      // ← Contains deduplicated styles
      "layout_GDNBNG": { ... },
      "fill_0U6D7M": [ ... ],
      "Text/200": { ... }
    }
  }
}
```

**Purpose:**
- **Deduplication** - Store a style once, reference it many times
- **Efficiency** - Reduce JSON size (nodes reference IDs instead of repeating full definitions)

**Example:**
```json
// Without globalVars (REDUNDANT):
{
  "id": "A",
  "layout": { "mode": "column", "gap": "20px", "padding": "20px" }
},
{
  "id": "B",
  "layout": { "mode": "column", "gap": "20px", "padding": "20px" }  // DUPLICATE!
}

// With globalVars (DEDUPLICATED):
{
  "id": "A",
  "layout": "layout_ABC123"  // Reference to global style
},
{
  "id": "B",
  "layout": "layout_ABC123"  // Same reference
}
// globalVars:
{
  "styles": {
    "layout_ABC123": { "mode": "column", "gap": "20px", "padding": "20px" }
  }
}
```

---

#### 2. **Global Styles** (Design Tokens in `styles.json`)

**What it is:**
- **Extracted design system tokens** from `globalVars.styles`
- Created by our custom `extractDesignTokens()` function
- **Human-readable** color/typography/spacing values

**Location:** In `cache/figma-{key}/styles.json`

**Structure:**
```json
{
  "colors": { "white": "#FFFFFF", "500": "#262626", ... },
  "typography": { "Text/200": { "fontSize": "12px", ... } },
  "spacing": [0, 4, 8, 12, 16, 20, ...],
  "breakpoints": { "mobile": 388, "desktop": 1400 }
}
```

**Purpose:**
- **Design System** - Feed to Tailwind config, CSS variables
- **LLM Context** - Tell architect what colors/fonts/spacing exist
- **Code Generation** - Use tokens in component generation

---

### The Relationship

```
globalVars.styles (Raw deduplication)
         ↓
   extractDesignTokens()
         ↓
  styles.json (Design system)
```

**Concrete Example:**

**Step 1: In `design-data.json`**
```json
{
  "nodes": [
    {
      "id": "text-1",
      "textStyle": "Text/200",  // ← Reference
      "fills": "500"            // ← Reference
    }
  ],
  "globalVars": {
    "styles": {
      "Text/200": {
        "fontFamily": "Maison Neue",
        "fontSize": 12,
        "fontWeight": 400
      },
      "500": ["#262626"]
    }
  }
}
```

**Step 2: Extract to `styles.json`**
```json
{
  "typography": {
    "Text/200": {
      "fontFamily": "Maison Neue",
      "fontSize": "12px",      // ← Normalized
      "fontWeight": 400
    }
  },
  "colors": {
    "500": "#262626"           // ← Extracted from array
  }
}
```

---

### Why We Have Both

| Artifact | Purpose | Used By |
|----------|---------|---------|
| **`globalVars.styles`** | Deduplication within Figma data | Node references (`"layout": "layout_ABC"`) |
| **`styles.json`** | Design system tokens | Tailwind config, LLM prompts, theme generation |

**Analogy:**
- `globalVars.styles` = **Internal database** (for referential integrity)
- `styles.json` = **API export** (for external consumption)

---

## Part 5: Is Our Cache Sufficient for Master Plan?

### The Master Plan Requires:

1. ✅ **Design Tokens** - We have this (`styles.json`)
2. ❌ **Frame List** - We have 9 mocks, 1 real (INSUFFICIENT)
3. ❌ **Sample Nodes** - We have 1/10 required (INSUFFICIENT)
4. ❌ **Component Discovery** - Can't detect patterns from 1 frame (INSUFFICIENT)
5. ❌ **Database Inference** - Can't infer schema from just Listing page (INSUFFICIENT)

### What the LLM Needs to See:

**For E-commerce Schema Inference:**
- **Landing Page** → Hero, featured products, categories
- **Product Listing** → Filters, sort, pagination (✅ We have this)
- **Product Detail** → Product model, reviews, variants
- **Cart** → Cart items, quantities, totals
- **Checkout** → Shipping, payment, order summary
- **Profile** → User data, order history, preferences

**From 1 Frame (Listing), the LLM can infer:**
- ✅ There's a Products table
- ✅ Products have: name, price, color variants, images
- ❌ **CANNOT** infer: User table, Order table, Review table, Cart table
- ❌ **CANNOT** infer: Full component registry (needs to see other pages)
- ❌ **CANNOT** map routes (only knows `/listing`)

---

## Part 6: Root Cause Analysis

### Why Do We Have This Gap?

**Reason 1: API Rate Limit Hit**
```
[ERROR] Fetch failed with status 429: Too Many Requests
```

We hit Figma's rate limit during `scripts/ingest-figma.ts`, so we couldn't fetch the real file structure.

**Reason 2: Workaround Created Mock Data**
To proceed with testing, `scripts/seed-cache.ts` created 9 mock frames:
```typescript
{ name: "Landing", id: "mock:001", type: "FRAME" }  // FAKE
```

**Reason 3: Only Had One Deep Node**
We already had `design-data.json` (Listing component) from previous fetch, so we cached that as `nodes/10_2275.json`.

---

## Part 7: Action Plan to Fix Phase 0

### Immediate Actions Required:

#### 1. **Wait for API Rate Limit Reset**
- Figma resets rate limits after ~1 hour
- OR wait until tomorrow

#### 2. **Re-run Full Ingestion**
```bash
# Once rate limit resets
npx tsx scripts/ingest-figma.ts
```

**What this will do:**
- Fetch `/files/{key}?depth=2` (ALL frames)
- Extract real IDs for Landing, Cart, Product Detail, etc.
- Save to `structure.json` with REAL IDs

#### 3. **Sample and Cache 10 Nodes**
Update planner to fetch 10 representative nodes:
```typescript
const sampleIds = intelligentSample(structure.frames, 10);
// This will fetch: Landing, Listing, Product Detail, Cart, Checkout, Profile, etc.

for (const id of sampleIds) {
  const node = await figmaService.getRawNode(fileKey, id);
  const simplified = simplifyRawFigmaObject(node, allExtractors);
  saveCache(`nodes/${id.replace(/:/g, '_')}.json`, simplified);
}
```

#### 4. **Verify globalVars Completeness**
Check if different frames have different design tokens:
- Does Landing page use different colors?
- Does Product Detail have unique typography?
- Merge all `globalVars` from 10 nodes into `styles.json`

---

## Part 8: Recommendations

### Short-Term (This Session):

1. ✅ **Document the gap** (this file)
2. ⏳ **Wait for rate limit** (or use backup API key)
3. 🔄 **Re-run ingestion** with real data
4. ✅ **Update styles.json** if new tokens found

### Long-Term (Architecture):

1. **Add Frame Metadata to structure.json**
   ```json
   {
     "frames": [
       {
         "name": "Landing",
         "id": "10:100",
         "type": "FRAME",
         "tags": ["homepage", "marketing"],     // NEW
         "complexity": "high",                   // NEW
         "componentCount": 25                    // NEW
       }
     ]
   }
   ```

2. **Implement Progressive Caching**
   - Fetch breadth-first (structure) immediately
   - Fetch depth-first (nodes) on-demand during Phase 1
   - Cache as you go

3. **Add Cache Validation**
   ```typescript
   function validateCache(cacheDir) {
     const structure = loadCache(`${cacheDir}/structure.json`);
     const mockCount = structure.frames.filter(f => f.id.startsWith('mock:')).length;
     
     if (mockCount > 0) {
       throw new Error(`Cache contains ${mockCount} mock frames. Re-run ingestion.`);
     }
   }
   ```

---

## Conclusion

### Summary of Findings:

| Requirement | Status | Notes |
|-------------|--------|-------|
| **Full frame list** | ⚠️ **PARTIAL** | 1 real + 9 mocks |
| **Design tokens** | ✅ **COMPLETE** | Properly extracted |
| **10 sample nodes** | ❌ **MISSING** | Only have 1/10 |
| **Ready for Phase 1** | ❌ **NO** | Need real data |

### The Answer to Your Questions:

**Q1: "Is the cache enough to create the master plan?"**
**A:** ❌ **NO** - We need:
- Real frame IDs (not mocks)
- 10 sampled nodes (not just 1)
- Complete component discovery (need to see all page types)

**Q2: "What is globalVars versus global styles?"**
**A:**
- **`globalVars`** = Internal deduplication storage (in design-data.json)
- **`global styles`** (styles.json) = Extracted design system tokens
- They're related but serve different purposes (see Part 4)

---

### Next Step:

Wait for Figma API rate limit reset, then run:
```bash
npx tsx scripts/ingest-figma.ts
```

This will populate the cache with **REAL** frame data, enabling Phase 1 to properly generate the Master Plan.

---

**Status**: 🔴 **Phase 0 Incomplete** (Mock data, needs real ingestion)  
**Blocker**: API rate limit (429 error)  
**ETA**: 1 hour or next session
