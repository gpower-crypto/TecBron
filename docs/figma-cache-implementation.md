# Figma Cache Implementation - Complete Guide

## Overview

Database-backed Figma caching with automatic 24-hour TTL for Vercel compatibility and storage efficiency.

---

## ✅ What Was Implemented

### 1. **Database Schema**
- **Table:** `figma_cache` with 24-hour auto-expiry
- **Cache Types:** skeleton, frame, styles, framelist
- **Unique Constraint:** (project_id, file_key, cache_type, node_id)
- **Auto-cleanup:** SQL function `cleanup_expired_figma_cache()`

### 2. **Backend Service**
- **File:** `conductor/auth/figma-cache-service.ts`
- **Methods:**
  - `get()` - Retrieve cached data
  - `set()` - Store with 24h TTL
  - `invalidate()` - Force refresh
  - `exists()` - Check cache validity

### 3. **Dual-Cache Strategy**
Updated files to support **both** filesystem (local dev) and database (Vercel):
- **`conductor/figma-ingester.ts`** - Caches skeleton + styles
- **`conductor/orchestrator.ts`** - Caches deep frame data
- **Priority:** Filesystem first (fastest), database fallback

### 4. **Cron Job Endpoint**
- **File:** `conductor/auth/cron-routes.ts`
- **Endpoint:** `GET /api/cron/cleanup-figma-cache`
- **Schedule:** Daily at 3 AM UTC via `vercel.json`

---

## 📋 How to Deploy

### **Step 1: Run SQL in Supabase Editor**

Copy-paste this into your Supabase SQL Editor:

```sql
-- Create figma_cache table with simple 24-hour TTL
CREATE TABLE public.figma_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  file_key TEXT NOT NULL,
  cache_type TEXT NOT NULL CHECK (cache_type IN ('skeleton', 'frame', 'styles', 'framelist')),
  node_id TEXT,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours') NOT NULL,
  UNIQUE(project_id, file_key, cache_type, node_id)
);

-- Create indexes
CREATE INDEX idx_figma_cache_lookup ON public.figma_cache(project_id, file_key, cache_type, node_id);
CREATE INDEX idx_figma_cache_project ON public.figma_cache(project_id);
CREATE INDEX idx_figma_cache_expiry ON public.figma_cache(expires_at);

-- Enable RLS
ALTER TABLE public.figma_cache ENABLE ROW LEVEL SECURITY;

-- RLS policies for read and write
CREATE POLICY "Users can view own figma cache"
  ON public.figma_cache FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = figma_cache.project_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own figma cache"
  ON public.figma_cache FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = figma_cache.project_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own figma cache"
  ON public.figma_cache FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = figma_cache.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Cleanup function (run daily)
CREATE OR REPLACE FUNCTION cleanup_expired_figma_cache()
RETURNS void AS $$
BEGIN
  DELETE FROM public.figma_cache WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT ALL ON public.figma_cache TO authenticated;
```

### **Step 2: Enable Automatic Cleanup**

**Option A: Supabase pg_cron (Recommended)**

Run this in Supabase SQL Editor:

```sql
-- Schedule daily cleanup at 3 AM UTC
SELECT cron.schedule(
  'cleanup-figma-cache',
  '0 3 * * *',
  $$ SELECT cleanup_expired_figma_cache(); $$
);
```

**Option B: Vercel Cron**

The `vercel.json` file is already configured to call `/api/cron/cleanup-figma-cache` daily at 3 AM UTC.

Just deploy to Vercel - no additional setup needed!

### **Step 3: Test the Implementation**

1. **Start backend server:**
   ```bash
   cd conductor
   npm run dev
   ```

2. **Test cache endpoints:**
   ```bash
   # Health check
   curl http://localhost:3001/api/cron/health

   # Manual cleanup (test)
   curl http://localhost:3001/api/cron/cleanup-figma-cache
   ```

3. **Test generation with cache:**
   - Import a Figma file
   - Start generation
   - Check database: `SELECT * FROM figma_cache;`
   - You should see skeleton and frame entries with `expires_at` timestamps

---

## 🎯 How It Works

### **Cache Lifecycle**

```
1. User imports Figma file
   ↓
2. Skeleton cached (filesystem + database, expires in 24h)
   ↓
3. User selects frames and starts build
   ↓
4. Each frame cached as it's fetched (filesystem + database, expires in 24h)
   ↓
5. Generation completes
   ↓
6. Cache expires after 24 hours
   ↓
7. Cleanup job deletes expired entries
```

### **All Scenarios Covered**

| Scenario | What Happens | Cache Behavior |
|----------|--------------|----------------|
| ✅ **Complete in 1 day** | Cache valid throughout | Cleaned up next day |
| ⏸️ **Stop → Resume in 2 hours** | Cache still valid | Resume works instantly |
| ⏸️ **Stop → Resume after 2 days** | Cache expired | Re-fetch from Figma (2 sec) |
| 🗑️ **Abandon project** | No activity | Auto-deleted after 24h |
| 🔄 **Restore old version** | Cache expired | Fresh fetch gets latest design |
| 🚀 **Vercel deployment** | Filesystem wiped | Database cache survives! |

---

## 🔍 Verification

### **Check Cache in Database**

```sql
-- View all cached items
SELECT
  project_id,
  file_key,
  cache_type,
  node_id,
  created_at,
  expires_at,
  (expires_at - NOW()) as time_remaining
FROM figma_cache
ORDER BY created_at DESC;

-- Count cache entries by type
SELECT cache_type, COUNT(*)
FROM figma_cache
GROUP BY cache_type;
```

### **Monitor Cache Hits**

Check your backend logs:
```
[Ingester] Skeleton cache hit (filesystem) for abc123 — skipping fetch
[Ingester] Skeleton cache hit (database) for abc123 — restoring to filesystem
     Frame cache hit (database): 123:456
```

### **Force Cache Refresh**

To clear cache and re-fetch fresh data:

```sql
-- Clear all cache for a specific project
DELETE FROM figma_cache WHERE project_id = 'your-project-uuid';

-- Clear all cache for a specific Figma file
DELETE FROM figma_cache WHERE file_key = 'your-figma-key';
```

---

## 🛠️ Troubleshooting

### **Cache not saving to database**

1. Check Supabase connection:
   ```bash
   echo $SUPABASE_URL
   echo $SUPABASE_SERVICE_KEY
   ```

2. Check RLS policies:
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'figma_cache';
   ```

3. Check backend logs for errors:
   ```
   Failed to cache to database: [error message]
   ```

### **Cache never expires**

1. Verify cleanup function exists:
   ```sql
   SELECT * FROM pg_proc WHERE proname = 'cleanup_expired_figma_cache';
   ```

2. Check cron schedule:
   ```sql
   -- Supabase
   SELECT * FROM cron.job WHERE jobname = 'cleanup-figma-cache';
   ```

3. Manually trigger cleanup:
   ```bash
   curl http://localhost:3001/api/cron/cleanup-figma-cache
   ```

### **Out of database storage**

If cache grows too large, reduce TTL:

```sql
-- Change default TTL to 12 hours
ALTER TABLE figma_cache
ALTER COLUMN expires_at
SET DEFAULT (NOW() + INTERVAL '12 hours');
```

---

## 📊 Storage Estimates

**Average cache sizes:**
- Skeleton: ~50-200 KB per file
- Frame: ~10-100 KB per frame
- Styles: ~5-20 KB per file

**Example project (10 frames):**
- Skeleton: 100 KB
- 10 frames: 500 KB
- Styles: 10 KB
- **Total: ~600 KB**

**Storage capacity:**
- Supabase Free Tier: 500 MB → ~800 projects with 10 frames each
- 24-hour TTL ensures automatic cleanup

---

## 🚀 Next Steps

1. ✅ Deploy the SQL schema to Supabase
2. ✅ Enable automatic cleanup (pg_cron or Vercel cron)
3. ✅ Test with a real Figma file
4. ✅ Monitor cache hit rates in logs
5. ⏭️ (Optional) Add cache analytics dashboard

---

## 💡 Future Enhancements

- **Compression:** Store JSONB compressed to save 50-70% space
- **Analytics:** Track cache hit/miss rates per user
- **Smart TTL:** Extend TTL for frequently-accessed files
- **CDN Integration:** Cache Figma images via CDN (not JSON data)

---

**You're all set!** The cache system is fully implemented and ready to deploy. 🎉
