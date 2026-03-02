# Figma Cache Strategy for Production

## Overview

Efficient Figma data caching strategy optimized for Vercel deployment with database-backed persistence.

---

## Strategy

### **1. Database-First Caching (Recommended for Production)**

Store all Figma cache in **Supabase** instead of filesystem:

```sql
-- New table: figma_cache
CREATE TABLE public.figma_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  file_key TEXT NOT NULL,
  cache_type TEXT NOT NULL CHECK (cache_type IN ('skeleton', 'frame', 'styles')),
  node_id TEXT, -- NULL for skeleton/styles, specific frameId for frames
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  UNIQUE(file_key, cache_type, node_id)
);

CREATE INDEX idx_figma_cache_lookup ON public.figma_cache(file_key, cache_type, node_id);
CREATE INDEX idx_figma_cache_expiry ON public.figma_cache(expires_at);
```

### **2. TTL Strategy**

| Cache Type | TTL | Reason |
|------------|-----|--------|
| **Skeleton** | 24 hours | Planning data, rarely changes mid-project |
| **Frame Data** | 24 hours | Build data, can re-fetch if stale |
| **Styles** | 24 hours | Design tokens, stable |
| **Frame List** | 1 hour | Quick preview, may change frequently |

### **3. Cache Lifecycle**

```
┌─────────────────────────────────────────────────────┐
│ User imports Figma file                             │
│  ↓                                                   │
│ 1. Check DB for skeleton (file_key, 'skeleton')    │
│    - If exists & not expired → Use cached          │
│    - If expired/missing → Fetch from Figma API     │
│  ↓                                                   │
│ 2. User selects frames & starts build              │
│  ↓                                                   │
│ 3. For each frame:                                  │
│    - Check DB (file_key, 'frame', frameId)          │
│    - If cached & valid → Use it                     │
│    - If missing → Fetch & cache with 24h TTL       │
│  ↓                                                   │
│ 4. Background cleanup (cron job)                    │
│    - DELETE FROM figma_cache WHERE expires_at < NOW()│
└─────────────────────────────────────────────────────┘
```

### **4. Cleanup Strategy**

**Option A: Database Cleanup (Automatic)**
```sql
-- Run this as a Supabase scheduled function (daily)
DELETE FROM public.figma_cache WHERE expires_at < NOW();
```

**Option B: Vercel Cron Job**
```typescript
// /api/cron/cleanup-figma-cache
export default async function handler(req, res) {
  const { supabase } = await import('../lib/supabase');

  const { error } = await supabase
    .from('figma_cache')
    .delete()
    .lt('expires_at', new Date().toISOString());

  if (error) return res.status(500).json({ error: error.message });

  res.json({ success: true, cleaned: true });
}
```

### **5. Session-Based Invalidation**

When user reloads/resumes:
- **Skeleton**: Re-use if < 24 hours old
- **Frame data**: Re-use if < 24 hours old
- **Force refresh**: Add `?refresh=true` param to clear project's cache

---

## Implementation Plan

### **Phase 1: Add Database Schema**
```sql
-- Add to supabase-schema.sql
CREATE TABLE public.figma_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  file_key TEXT NOT NULL,
  cache_type TEXT NOT NULL CHECK (cache_type IN ('skeleton', 'frame', 'styles', 'framelist')),
  node_id TEXT,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  UNIQUE(file_key, cache_type, node_id)
);

CREATE INDEX idx_figma_cache_lookup ON public.figma_cache(file_key, cache_type, node_id);
CREATE INDEX idx_figma_cache_expiry ON public.figma_cache(expires_at);

-- Auto-cleanup function (Supabase scheduled)
CREATE OR REPLACE FUNCTION cleanup_expired_figma_cache()
RETURNS void AS $$
BEGIN
  DELETE FROM public.figma_cache WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;
```

### **Phase 2: Create Cache Service**
```typescript
// conductor/auth/figma-cache-service.ts
import { supabase } from './supabase.js';

type CacheType = 'skeleton' | 'frame' | 'styles' | 'framelist';

export class FigmaCacheService {
  private getTTL(type: CacheType): number {
    const ttls = {
      skeleton: 24 * 60 * 60 * 1000,   // 24 hours
      frame: 24 * 60 * 60 * 1000,      // 24 hours
      styles: 24 * 60 * 60 * 1000,     // 24 hours
      framelist: 1 * 60 * 60 * 1000    // 1 hour
    };
    return ttls[type];
  }

  async get(fileKey: string, type: CacheType, nodeId?: string): Promise<any | null> {
    const { data, error } = await supabase
      .from('figma_cache')
      .select('data, expires_at')
      .eq('file_key', fileKey)
      .eq('cache_type', type)
      .eq('node_id', nodeId || null)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (error || !data) return null;
    return data.data;
  }

  async set(fileKey: string, type: CacheType, data: any, nodeId?: string): Promise<void> {
    const ttl = this.getTTL(type);
    const expiresAt = new Date(Date.now() + ttl).toISOString();

    await supabase
      .from('figma_cache')
      .upsert({
        file_key: fileKey,
        cache_type: type,
        node_id: nodeId || null,
        data,
        expires_at: expiresAt,
        created_at: new Date().toISOString()
      }, {
        onConflict: 'file_key,cache_type,node_id'
      });
  }

  async invalidate(fileKey: string, type?: CacheType): Promise<void> {
    const query = supabase
      .from('figma_cache')
      .delete()
      .eq('file_key', fileKey);

    if (type) {
      query.eq('cache_type', type);
    }

    await query;
  }
}
```

### **Phase 3: Update Figma Ingester**
```typescript
// conductor/figma-ingester.ts
import { FigmaCacheService } from './auth/figma-cache-service.js';

const cacheService = new FigmaCacheService();

export async function ingestFigmaFile(fileKey: string, figmaToken?: string): Promise<any> {
  // Check database cache first
  const cached = await cacheService.get(fileKey, 'skeleton');
  if (cached) {
    logger.info(`[Ingester] Skeleton cache hit from DB for ${fileKey}`);
    return cached;
  }

  // Fetch from Figma API...
  const skeleton = /* ... fetch logic ... */;

  // Store in database
  await cacheService.set(fileKey, 'skeleton', skeleton);

  return skeleton;
}
```

### **Phase 4: Update Orchestrator**
```typescript
// conductor/orchestrator.ts
private async fetchDeepNode(nodeId: string): Promise<any> {
  // Check database cache first
  const cached = await this.cacheService.get(this.fileKey, 'frame', nodeId);
  if (cached) {
    logger.info(`[Orchestrator] Frame cache hit from DB: ${nodeId}`);
    return cached;
  }

  // Fetch from Figma API...
  const deepData = /* ... fetch logic ... */;

  // Store in database with 24h TTL
  await this.cacheService.set(this.fileKey, 'frame', deepData, nodeId);

  return deepData;
}
```

---

## Benefits

✅ **Vercel-compatible** - No filesystem dependency
✅ **Persistent** - Survives deployments/restarts
✅ **Auto-cleanup** - Expired cache removed automatically
✅ **Scalable** - Works across multiple instances
✅ **Cost-efficient** - Only stores what's actively used
✅ **User-friendly** - No manual cache management needed

---

## Migration Notes

1. **Backward Compatibility**: Keep filesystem cache as fallback during migration
2. **Testing**: Test with cache enabled/disabled
3. **Monitoring**: Log cache hit/miss rates
4. **Rollback**: Easy to switch back to filesystem if needed

---

## Future Enhancements

- **Compression**: Store JSONB compressed to save space
- **Analytics**: Track which files/frames are most accessed
- **Smart TTL**: Increase TTL for rarely-changed files
- **CDN Integration**: Cache static Figma images via CDN
