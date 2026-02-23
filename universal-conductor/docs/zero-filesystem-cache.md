# Zero Filesystem Cache Implementation

## Overview

Updated Figma caching to use **database-only** storage with **in-memory optimization** — **NO filesystem accumulation**.

---

## ✅ What Changed

### **Before (Dual-Cache with Filesystem Bloat)**

```
1. Fetch Figma data
2. Write to filesystem (context-layer/cache/figma-{fileKey}/)
3. Write to database (24h TTL)
4. Filesystem never cleaned → accumulates forever ❌
```

### **After (Database-Only, Zero Bloat)**

```
1. Check in-memory cache (5min TTL) → fast
2. Check database cache (24h TTL) → persistent
3. Fetch from Figma API if both miss
4. Cache to database + memory
5. NO filesystem writes → zero accumulation ✅
```

---

## 🔄 Cache Flow

```
┌─────────────────────────────────────────────────────────┐
│ User requests Figma data (skeleton/frame)              │
│  ↓                                                       │
│ 1. Check in-memory Map cache (fastest)                 │
│    - Hit: Return immediately                            │
│    - Miss: Continue to step 2                           │
│  ↓                                                       │
│ 2. Check database cache (persistent)                   │
│    - Hit: Store in memory + return                      │
│    - Miss: Continue to step 3                           │
│  ↓                                                       │
│ 3. Fetch from Figma API                                │
│  ↓                                                       │
│ 4. Cache to:                                            │
│    - Database (24h TTL, survives restarts)             │
│    - Memory (5min TTL, same-request optimization)      │
│  ↓                                                       │
│ 5. Return data                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 📝 Files Modified

### **1. `conductor/figma-ingester.ts`**

**Changes:**
- ✅ Added in-memory Map cache (5min TTL)
- ✅ Removed ALL filesystem writes
- ✅ Returns skeleton data object (not file path)
- ✅ Database-first caching with memory optimization

**Before:**
```typescript
export async function ingestFigmaFile(fileKey: string, figmaToken?: string): Promise<string> {
    const skeletonPath = path.join(cacheDir, "skeleton.json");

    if (fs.existsSync(skeletonPath)) {
        return skeletonPath; // Returns file path
    }

    // Fetch from Figma...
    fs.writeFileSync(skeletonPath, JSON.stringify(skeleton));
    return skeletonPath;
}
```

**After:**
```typescript
export async function ingestFigmaFile(fileKey: string, projectId?: string, figmaToken?: string): Promise<any> {
    // Check in-memory cache (5min TTL)
    const cached = memoryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < MEMORY_CACHE_TTL) {
        return cached.skeleton; // Returns data directly
    }

    // Check database cache (24h TTL)
    if (projectId) {
        const cachedSkeleton = await cacheService.get(projectId, fileKey, 'skeleton');
        if (cachedSkeleton) {
            memoryCache.set(cacheKey, { skeleton: cachedSkeleton, ... });
            return cachedSkeleton;
        }
    }

    // Fetch from Figma, cache to database + memory, return data
}
```

### **2. `conductor/orchestrator.ts`**

**Changes:**
- ✅ Added in-memory Map cache for frame data
- ✅ Removed filesystem writes in `fetchDeepNode()`
- ✅ Database-first caching with memory optimization

**Before:**
```typescript
private async fetchDeepNode(nodeId: string): Promise<any> {
    const cachePath = `context-layer/cache/figma-${fileKey}/nodes/${nodeId}.json`;

    if (fs.existsSync(cachePath)) {
        return JSON.parse(fs.readFileSync(cachePath));
    }

    // Fetch from API...
    fs.writeFileSync(cachePath, JSON.stringify(simplified));
    return simplified;
}
```

**After:**
```typescript
private async fetchDeepNode(nodeId: string): Promise<any> {
    // Check in-memory cache (5min TTL)
    const memCached = frameMemoryCache.get(cacheKey);
    if (memCached && Date.now() - memCached.timestamp < MEMORY_CACHE_TTL) {
        return memCached.data;
    }

    // Check database cache (24h TTL)
    if (this.projectId) {
        const cached = await cacheService.get(this.projectId, this.fileKey, 'frame', nodeId);
        if (cached) {
            frameMemoryCache.set(cacheKey, { data: cached, timestamp: Date.now() });
            return cached;
        }
    }

    // Fetch from API, cache to database + memory, return data
}
```

### **3. `conductor/flow-mapper.ts`**

**Changes:**
- ✅ Removed filesystem dependency
- ✅ Uses skeleton data returned from `ingestFigmaFile()` directly

**Before:**
```typescript
if (!fs.existsSync(skeletonPath)) {
    await ingestFigmaFile(fileKey, figmaToken);
}

const skeleton = JSON.parse(fs.readFileSync(skeletonPath, "utf-8"));
```

**After:**
```typescript
const skeleton = await ingestFigmaFile(fileKey, undefined, figmaToken);
```

---

## 🎯 Benefits

| Feature | Before | After |
|---------|--------|-------|
| **Filesystem bloat** | ❌ Accumulates forever | ✅ Zero writes |
| **Local dev speed** | ✅ Fast (filesystem) | ✅ Fast (in-memory) |
| **Vercel compatibility** | ⚠️ /tmp only, wiped | ✅ Database persists |
| **Cache cleanup** | ❌ Manual deletion | ✅ Auto 24h TTL |
| **Restart recovery** | ❌ Lost (ephemeral) | ✅ Database survives |
| **Same-request speed** | ✅ Fast (filesystem) | ✅ Fast (in-memory) |
| **Multi-container** | ❌ Per-container cache | ✅ Shared via database |

---

## 📊 Cache Characteristics

### **In-Memory Cache**

- **TTL:** 5 minutes
- **Scope:** Per-container (not shared)
- **Purpose:** Same-request optimization
- **Cleared:** On server restart or TTL expiry
- **Storage:** RAM (Map)

### **Database Cache**

- **TTL:** 24 hours
- **Scope:** Global (shared across containers)
- **Purpose:** Persistent storage, restart recovery
- **Cleared:** Auto-cleanup cron job (daily 3 AM)
- **Storage:** Supabase JSONB

---

## 🧪 Testing

### **Test 1: Fresh Fetch**

```bash
# Clear all cache
DELETE FROM figma_cache;

# Start generation
# Expected logs:
[Ingester] Fetching skeleton for abc123...
[Ingester] 💾 Cached to database (24h TTL)
[Ingester] ✅ Ingested abc123 — skeleton: 50.2 KB
```

### **Test 2: Database Cache Hit**

```bash
# Restart server (clears in-memory cache)
# Start generation with same Figma file
# Expected logs:
[Ingester] Skeleton cache hit (database) for abc123
```

### **Test 3: Memory Cache Hit**

```bash
# Same request within 5 minutes (no server restart)
# Expected logs:
[Ingester] Skeleton cache hit (memory) for abc123
```

### **Test 4: Verify No Filesystem Writes**

```bash
# Before generation
ls context-layer/cache/
# Should show: user_requirements.json (only)

# After generation
ls context-layer/cache/
# Should STILL show: user_requirements.json (only)
# NO figma-* directories created ✅
```

---

## 🔍 Verification Queries

### **Check Database Cache**

```sql
-- View all cached items
SELECT
  file_key,
  cache_type,
  node_id,
  created_at,
  expires_at,
  pg_size_pretty(pg_column_size(data)) as size
FROM figma_cache
ORDER BY created_at DESC;
```

### **Check Cache Hit Rate**

```sql
-- Count cache entries by type
SELECT
  cache_type,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE expires_at > NOW()) as valid,
  COUNT(*) FILTER (WHERE expires_at <= NOW()) as expired
FROM figma_cache
GROUP BY cache_type;
```

---

## 🚨 Breaking Changes

### **API Change: `ingestFigmaFile()`**

**Before:**
```typescript
const skeletonPath = await ingestFigmaFile(fileKey, figmaToken);
const skeleton = JSON.parse(fs.readFileSync(skeletonPath, "utf-8"));
```

**After:**
```typescript
const skeleton = await ingestFigmaFile(fileKey, projectId, figmaToken);
// skeleton is the data object directly, not a file path
```

**Impact:**
- ✅ `flow-mapper.ts` - Already updated
- ✅ `figma-api.ts` - Fire-and-forget, no change needed
- ⚠️ Any custom CLI scripts - Need to update

---

## ✅ Migration Complete

**Filesystem cache eliminated:**
- ❌ `context-layer/cache/figma-{fileKey}/`
- ❌ `cache/figma/{fileKey}-*.json`

**Database cache active:**
- ✅ `figma_cache` table with 24h TTL
- ✅ Auto-cleanup via cron job
- ✅ In-memory optimization (5min TTL)

**Result:**
- 🎉 Zero filesystem bloat
- 🎉 Vercel-ready
- 🎉 Auto-cleanup
- 🎉 Fast performance

---

**Ready to deploy!** 🚀
