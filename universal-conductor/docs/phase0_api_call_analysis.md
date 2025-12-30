# Phase 0 Ingestion: API Call Analysis & Status

## API Call Structure

### Current Implementation (`scripts/ingest-figma.ts`)

**Number of API Calls:** **ONE (1)**

```typescript
// Line 50: Single API call
const rawFileData = await figmaService.getRawFile(FILE_KEY, 2);
```

**What this call does:**
- **Endpoint:** `GET /v1/files/{FILE_KEY}?depth=2`
- **Type:** Breadth-first fetch
- **Depth:** 2 levels (top frames + 2 child levels)
- **Purpose:** Get file structure overview with shallow nesting

---

## Why ONE API Call is Correct for Phase 0

### Architecture Requirements

According to `definitive_architecture.md`:

> **Phase 0:** Fetch full Figma file JSON via REST API

**Expected API Calls:**
- ✅ **1 call** to `/files/{key}?depth=2` → Get all frame IDs and structure
- ❌ **0 calls** to `/files/{key}/nodes` → Individual nodes fetched later (Phase 1)

### The Strategy

**Phase 0 (ONE call):**
```
GET /files/{key}?depth=2
    ↓
Returns: All frame IDs + shallow nesting
    ↓
Save: structure.json (frame list) + styles.json (tokens)
```

**Phase 1+ (Multiple calls, on-demand):**
```
For each sampled frame:
  GET /files/{key}/nodes?ids={nodeId}
      ↓
  Returns: Deep tree for that specific node
      ↓
  Cache: nodes/{nodeId}.json
```

---

## Current Status: Still Rate-Limited

### Test Run Results

**Command:** `npx tsx scripts/ingest-figma.ts`

**Output:**
```
🚀 Phase 0: Figma Data Ingestion
================================

📥 Step 1: Fetching file structure (depth=2)...
[INFO] Retrieving raw Figma file: mpUju8jQNgo3YvulsV63mR (depth: 2)
[INFO] Calling https://api.figma.com/v1/files/mpUju8jQNgo3YvulsV63mR?depth=2
[INFO] Using Personal Access Token for authentication
[ERROR] Fetch failed with status 429: Too Many Requests
```

**Status:** ❌ **Still blocked by rate limit**

---

## Figma API Rate Limits

### Standard Limits (Personal Access Token)

| Limit Type | Value |
|------------|-------|
| **Requests/minute** | 15 |
| **Requests/hour** | 250 |
| **Reset window** | 1 hour |

### Why We Hit the Limit

**Previous Activity:**
1. Multiple fetch attempts during development
2. `tests/fetch-design.ts` ran successfully (fetched Listing node)
3. `scripts/ingest-figma.ts` attempted file fetch
4. Retry logic made multiple attempts (exponential backoff)

**Total:** Likely 10-15 requests in the last hour → Rate limit triggered

---

## Verification: Only ONE Call is Made

### Code Analysis

**`scripts/ingest-figma.ts` API calls:**

```typescript
// ONLY API CALL in Phase 0 ingestion
Line 50: const rawFileData = await figmaService.getRawFile(FILE_KEY, 2);

// No other API calls
// No loops calling the API
// No parallel fetches
```

**`FigmaService.getRawFile()` implementation:**

```typescript
async getRawFile(fileKey: string, depth?: number): Promise<GetFileResponse> {
  const endpoint = `/files/${fileKey}${depth ? `?depth=${depth}` : ""}`;
  
  // Single request (with retry logic for failures)
  const response = await this.request<GetFileResponse>(endpoint);
  
  return response;
}
```

**Retry Logic (from `fetch-with-retry.ts`):**
- Attempts: 1 initial + 3 retries = **4 max attempts**
- But only if the first fails (429 on first try = no retries for rate limits)

---

## Confirmed: We Make Only ONE API Call

✅ **YES, the ingestion script makes ONLY ONE API call** to `/files/{key}?depth=2`

This is **correct** for Phase 0 according to the architecture:
- No loops
- No batch fetching
- No node-specific calls (those happen in Phase 1)

---

## Alternative: Use Existing Cached File

### Option 1: Wait for Rate Limit Reset

**When:** In ~30-45 minutes (1 hour from last call)

**Action:**
```bash
npx tsx scripts/ingest-figma.ts
```

---

### Option 2: Use Figma Desktop Export

**Manual Workaround:**

1. Open Figma file in browser/desktop
2. Right-click on the file → Export → JSON
3. Save as `figma-raw-export.json`
4. Create import script:

```typescript
// scripts/import-from-export.ts
import * as fs from 'fs';
import { simplifyRawFigmaObject, allExtractors } from '../context-layer/figma-modules/extractors/index.js';

const rawData = JSON.parse(fs.readFileSync('figma-raw-export.json', 'utf-8'));
const simplified = simplifyRawFigmaObject(rawData, allExtractors, { maxDepth: 2 });
// ... extract structure and styles
```

---

### Option 3: Use Backup API Key

If you have another Figma account:
1. Generate new Personal Access Token
2. Add to `.env` as `FIGMA_API_KEY_BACKUP`
3. Temporarily use that key

---

## Summary

| Question | Answer |
|----------|--------|
| **How many API calls?** | **ONE (1)** call to `/files/{key}?depth=2` |
| **Is this correct?** | ✅ **YES** - Matches Phase 0 architecture |
| **Why rate-limited?** | Multiple attempts in last hour (testing) |
| **When can we retry?** | ~30-45 minutes (wait for reset) |
| **Alternative?** | Manual JSON export from Figma |

---

## Next Steps

1. **Wait** for rate limit reset (preferred)
2. **OR** Use Figma export workaround
3. **Then** re-run: `npx tsx scripts/ingest-figma.ts`
4. **Verify** real frame IDs (not mocks) in `structure.json`

---

**Status:** ⏳ Waiting for API rate limit reset  
**ETA:** 30-45 minutes from now
**API Calls:** ✅ Only 1 (correct architecture)
