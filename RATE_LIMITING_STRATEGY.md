# Rate Limiting Strategy

## Overview

Universal Conductor uses a **fast-switching** strategy when hitting API rate limits. The system immediately switches to the next available model to keep generations moving without delays.

## Model Fallback Chain

```
gemini-3-flash-preview (best)
    ↓
gemini-2.5-flash (stable, best coding model)
    ↓
gemini-2.5-flash-lite (lighter, fast)
    ↓
gemini-2.0-flash (older, reliable)
    ↓
gemini-flash-lite-latest (last resort)
```

## Rate Limit Handling

### When Rate Limited (API 429 Error)

When a model hits its per-minute rate limit, the API returns:
- **Error**: `429 Rate Limited`
- **Message**: `"Please retry in Xs"` (e.g., 4s, 10s, etc.)

### Strategy: Immediate Switch

```
Rate limited → Switch to next available model → Continue immediately (500ms delay)
```

**Example:**
```
gemini-3-flash-preview rate limited
→ Switch to gemini-2.5-flash
→ Continue generation (500ms delay)
✅ No waiting, keeps moving
```

### Why This Strategy?

✅ **Speed-first**: Minimal delays, best user experience
✅ **Responsive**: Never blocks waiting for a specific model
✅ **Quality maintained**: Next model in chain is still high-quality
✅ **Simple**: No complex decision logic

### When Switching Doesn't Help

If ALL models are on cooldown, the system waits for the suggested delay:
```
All models rate limited
→ Wait for API suggested delay (up to 90s max)
→ Retry on first available model
```

## Implementation

**Location**: [engine/agent.ts](engine/agent.ts) (lines 654-663)

```typescript
} else if (apiSuggestedDelay) {
    // Per-minute rate limit — put model on cooldown, switch if another available
    const currentModel = (this.model as any).model ?? "unknown";
    nextModel = modelManager.reportRateLimit(currentModel, apiSuggestedDelay * 1000);
    // If we got a different model we can retry now; otherwise wait
    delay = nextModel !== currentModel ? 500 : Math.min(apiSuggestedDelay, 90) * 1000;
}
```

**ModelManager**: [conductor/model-manager.ts](conductor/model-manager.ts)
- Tracks which models are on cooldown
- Returns next available model from chain
- Marks models as unavailable when daily quota exhausted

## Monitoring

Rate limit switches are logged:
```
✓ Model gemini-3-flash-preview rate limited → switching to gemini-2.5-flash
```

Check logs at `conductor/utils/logger.ts` for patterns.

## Daily Quota Exhaustion

When a model's **daily quota** is exhausted:
- Model is marked permanently unavailable (for process lifetime)
- Immediately switches to next model (no retry)
- Logs warning: `⚠️ Model X daily quota exhausted → permanently switching to Y`

## Two Separate Mechanisms

### 1. API Rate Limiting (This Strategy)
- **Trigger**: API returns 429 error
- **Action**: Switch to next model immediately
- **Cause**: Too many API requests per minute

### 2. Recursion Limit (Different!)
- **Trigger**: Agent takes too many turns (default: 30)
- **Action**: Increase limit (30 → 60 → 120), retry on SAME model
- **Cause**: Complex generation requiring many tool calls
- **Does NOT switch models**

## Summary

- **Priority**: Speed and responsiveness
- **Strategy**: Immediate model switching when rate limited
- **Fallback**: Full model chain ensures generation continues
- **Quality**: Next models are still high-quality (gemini-2.5-flash, etc.)
- **User Experience**: No waiting, smooth generation flow
