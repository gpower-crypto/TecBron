# Migration Guide: Legacy → Unified Pipeline

## What Changed?

### Before (Legacy Multi-Step Process)
```bash
# Step 1: Ingest Figma data
conductor ingest abc123xyz

# Step 2: Generate plan
conductor plan abc123xyz --prompt "Build e-commerce site"

# Step 3: Build
conductor build abc123xyz
```

### After (Unified Single Command)
```bash
# Everything in one command
conductor generate --file-key abc123xyz

# Or for text prompts
conductor generate "build a login form"
```

---

## Key Changes

### 1. New Unified Command

**Old:**
```bash
conductor plan <file-key>
conductor build <file-key>
```

**New:**
```bash
conductor generate --file-key <file-key>
# or
conductor generate --prompt "your request"
```

### 2. Auto-Routing

The system now **automatically decides** which pipeline to use:

- **Quick Pipeline** (⚡ <30s): Simple components/pages
- **Full Pipeline** (🏗️ 5-15min): Complex apps/Figma designs

**No manual decision needed!**

### 3. API Access

**New in 2.0:**
```typescript
import { ConductorAPI } from './conductor/api.js';

const api = new ConductorAPI();
const result = await api.generate({
  prompt: "build a login form"
});
```

---

## Backwards Compatibility

### ✅ Legacy Commands Still Work

All old commands remain functional:

```bash
conductor ingest <file-key>   # Still works
conductor plan <file-key>     # Still works
conductor build <file-key>    # Still works
```

**But we recommend using the new unified command for better UX.**

### ✅ Existing Output Directories

Old builds remain unchanged:
- `output/` - Legacy plan outputs
- `output-2026-*/` - Legacy build outputs

New builds use:
- `output-quick-*/` - Quick pipeline
- `output-2026-*/` - Full pipeline (same as before)

### ✅ Build Registry Format

Build registry (`.build-registry-*.json`) format is **unchanged**.
You can resume old builds:

```bash
conductor build abc123xyz --output output-2026-02-05T05-29-32
```

---

## Migration Steps

### Option 1: Start Using New Command (Recommended)

Just replace your workflow:

**Old workflow:**
```bash
npm run conductor ingest abc123
npm run conductor plan abc123
npm run conductor build abc123
```

**New workflow:**
```bash
npm run conductor generate --file-key abc123
```

### Option 2: Keep Using Legacy Commands

No migration needed! Keep using separate commands if you prefer manual control.

### Option 3: Programmatic Access

If you were calling the orchestrator directly:

**Old:**
```typescript
import { Orchestrator } from './conductor/orchestrator.js';
const orchestrator = new Orchestrator(fileKey);
await orchestrator.execute();
```

**New:**
```typescript
import { ConductorAPI } from './conductor/api.js';
const api = new ConductorAPI();
const result = await api.generate({ figmaFileKey: fileKey });
```

---

## Feature Comparison

| Feature | Legacy (1.x) | Unified (2.0) |
|---------|-------------|---------------|
| Figma ingestion | Manual `ingest` | Automatic |
| Planning | Manual `plan` | Automatic |
| Build | Manual `build` | Automatic |
| Simple requests | Not supported | ⚡ Quick pipeline |
| Text prompts | Not supported | ✅ Supported |
| API access | Not available | ✅ Full API |
| Auto-routing | Not available | ✅ AI-powered |
| Progress callbacks | Not available | ✅ Supported |

---

## New Capabilities

### 1. Text-to-Code (Quick Pipeline)

**Previously:** Not possible

**Now:**
```bash
conductor generate "build a login form"
```

### 2. Automatic Pipeline Selection

**Previously:** You had to decide upfront

**Now:** AI router analyzes and chooses optimal pipeline

### 3. Programmatic API

**Previously:** CLI only

**Now:**
```typescript
const result = await api.generate({
  prompt: "build a dashboard",
  onProgress: (msg) => console.log(msg)
});
```

### 4. Express/Serverless Integration

**Previously:** Not possible

**Now:**
```typescript
import { createExpressEndpoint } from './conductor/api.js';
app.post('/generate', createExpressEndpoint());
```

---

## Environment Variables

### No Changes Required

Same environment variables as before:

```env
GOOGLE_API_KEY=your_gemini_api_key
FIGMA_API_TOKEN=your_figma_token  # Optional for text prompts
```

**New in 2.0:** `GEMINI_API_KEY` also supported as alias for `GOOGLE_API_KEY`

---

## Breaking Changes

### ⚠️ Model Changed

**Old:**
```typescript
model: "gemini-3-flash-preview"  // Hardcoded
```

**New:**
```typescript
model: "gemini-2.0-flash-exp"  // Updated to latest
```

**Impact:** None (API compatible)

### ⚠️ Removed Hardcoded API Key

**Old (engine/agent.ts):**
```typescript
const apiKey = process.env.GOOGLE_API_KEY || "AIzaSyC...";  // Fallback hardcoded
```

**New:**
```typescript
const apiKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;  // No fallback
```

**Impact:** Must set environment variable (security improvement)

---

## Testing Your Migration

### Test Quick Pipeline

```bash
conductor generate "build a button component"
```

Expected output:
```
✅ Generation Complete!
📂 Output: output-quick-2026-02-13T...
⏱️  Duration: 18.5s
🛤️  Pipeline: QUICK
```

### Test Full Pipeline

```bash
conductor generate --file-key YOUR_FIGMA_FILE_KEY
```

Expected output:
```
✅ Generation Complete!
📂 Output: output-2026-02-13T...
⏱️  Duration: 487.2s
🛤️  Pipeline: FULL
```

### Test Legacy Commands

```bash
conductor plan YOUR_FIGMA_FILE_KEY
conductor build YOUR_FIGMA_FILE_KEY
```

Should work exactly as before.

---

## Troubleshooting

### "GOOGLE_API_KEY not found"

**Cause:** Removed hardcoded fallback API key

**Fix:** Set environment variable in `.env`:
```env
GOOGLE_API_KEY=your_key_here
```

### "Router chooses wrong pipeline"

**Cause:** AI analysis may misclassify complexity

**Fix:** Force specific pipeline:
```bash
conductor generate --quick "your request"  # Force quick
conductor generate --full "your request"   # Force full
```

### "Command not found: generate"

**Cause:** Using old CLI version

**Fix:** Update your code:
```bash
git pull origin main
npm install
```

---

## Rollback Plan

If you need to rollback to legacy behavior:

1. **Continue using legacy commands:**
   ```bash
   conductor ingest ...
   conductor plan ...
   conductor build ...
   ```

2. **Or checkout previous version:**
   ```bash
   git checkout v1.0.0
   npm install
   ```

---

## Support

- **Questions:** Open a GitHub issue
- **Documentation:** See `docs/unified_pipeline_guide.md`
- **Examples:** See `docs/how_to_run.md`

---

## What's Next?

After migrating, explore new features:

1. ✅ Try quick generation for rapid prototyping
2. ✅ Use API for web integration
3. ✅ Let router auto-select pipeline
4. ✅ Monitor performance improvements

---

**Migration Date:** February 13, 2026
**Version:** 1.x → 2.0
**Status:** Backwards compatible, no breaking changes for legacy commands
