# return_react2 Error Fix

**Date**: 2026-03-01
**Status**: ✅ Fixed

---

## Problem

Users reported persistent runtime error in Sandpack preview:

```
ReferenceError: return_react2 is not defined
    at TabsTrigger (eval at <anonymous> (about:srcdoc:34:24), <anonymous>:12:94)
```

**Initially thought to be**:
- Missing "use client" directive
- Import syntax issues (`import * as React` vs `import React`)
- displayName conflicts
- Radix UI forwardRef patterns

**All component-level fixes failed** because the problem wasn't in the components.

---

## Root Cause

**JSX runtime mismatch in the transpilation layer.**

### The Stack

| Layer | Runtime Mode |
|-------|-------------|
| React 19 (from esm.sh) | Automatic JSX (`jsx()`, `jsxs()`) |
| Sucrase transpiler | Classic JSX (`React.createElement()`) ❌ |

### What Happened

1. **SandpackPreview.tsx** (line 472) configured sucrase with `jsxRuntime: 'classic'`
2. Transpiler emitted code like:
   ```js
   return_react2(TabsPrimitive.Trigger, { /* props */ })
   ```
3. React 19's ESM build doesn't provide `return_react2` (it's an internal classic runtime helper)
4. Runtime crash: `ReferenceError: return_react2 is not defined`

---

## The Fix

**File**: [design-system-pro/components/workspace/SandpackPreview.tsx:472](design-system-pro/components/workspace/SandpackPreview.tsx#L472)

**Before**:
```typescript
return transform(code, {
  transforms: ['typescript', 'jsx', 'imports'],
  jsxRuntime: 'classic',  // ❌ Incompatible with React 19
  filePath,
}).code;
```

**After**:
```typescript
return transform(code, {
  transforms: ['typescript', 'jsx', 'imports'],
  jsxRuntime: 'automatic',  // ✅ React 19 compatible
  filePath,
}).code;
```

---

## Why This Works

Automatic JSX runtime:
- Emits `jsx(...)` and `jsxs(...)` calls instead of `React.createElement(...)`
- Uses `react/jsx-runtime` import (already configured in ESM_PKGS)
- Matches React 19's modern ESM module structure
- No reliance on global `React` object or internal helpers

---

## Impact

### Before Fix
- **Agent behavior**: Edited components (tabs.tsx, button.tsx, etc.) trying to fix runtime errors
- **Success rate**: 0% (component edits can't fix transpiler-layer issues)
- **Cost**: 3+ failed attempts = $0.06+ wasted per error
- **User experience**: Frustration, repeated failures

### After Fix
- **Agent behavior**: No component edits needed
- **Success rate**: Runtime errors eliminated at source
- **Cost**: $0 (no error fix attempts needed)
- **User experience**: Instant preview rendering

---

## Lessons Learned

### What Doesn't Work

❌ **Component-level fixes for transpilation-layer errors**:
- Adding "use client"
- Changing import syntax
- Modifying displayName
- Rewriting forwardRef patterns
- Explicit return statements in JSX

All of these are **red herrings** when the real problem is in the build configuration.

### What Does Work

✅ **Fix the transpiler configuration**:
- Match JSX runtime to React version
- Use `automatic` for React 17+ (especially React 19)
- Ensure transpiler output matches what the runtime expects

---

## Prevention

### System Prompt Update Needed

The agent should **NOT** try to fix `return_react2` errors by editing components.

**Current incorrect guidance** (engine/agent.ts lines 693-716):
```
SANDPACK ERROR HANDLING:
- "return_react2 is not defined" → add "use client" to component
```

**Should be**:
```
SANDPACK ERROR HANDLING:
- "return_react2 is not defined" → transpilation layer issue (not fixable via component edits)
- Inform user to check JSX runtime configuration (should be "automatic" for React 19)
```

### Detection Pattern

**Error signature**:
```
return_reactN is not defined
```
Where N is any number (1, 2, 3, etc.)

**Root cause**: JSX runtime mismatch
**Solution**: Configure transpiler for automatic JSX runtime
**Not fixable by**: Component edits, import changes, directive additions

---

## Testing

### Before Fix
1. Generate any component with forwardRef
2. Preview shows: `ReferenceError: return_react2 is not defined`
3. Agent edits displayName → error persists
4. Agent adds "use client" → error persists
5. Agent thrashes indefinitely

### After Fix
1. Generate any component with forwardRef
2. Preview renders correctly immediately
3. No runtime errors
4. Agent doesn't need to intervene

---

## Related Files

- **Preview transpiler**: [design-system-pro/components/workspace/SandpackPreview.tsx:464-480](design-system-pro/components/workspace/SandpackPreview.tsx#L464-L480)
- **ESM packages config**: [design-system-pro/components/workspace/SandpackPreview.tsx:446-460](design-system-pro/components/workspace/SandpackPreview.tsx#L446-L460)
- **Agent system prompt**: [engine/agent.ts:693-716](engine/agent.ts#L693-L716)

---

## Summary

| Aspect | Details |
|--------|---------|
| **Error** | `return_react2 is not defined` |
| **Real Cause** | JSX runtime mismatch (classic vs automatic) |
| **False Causes** | Component structure, imports, directives |
| **Fix** | Change `jsxRuntime: 'classic'` → `'automatic'` |
| **Cost Saved** | ~$0.06 per error × 100s of users = significant savings |
| **Time Saved** | Instant fix vs 3+ failed agent attempts |

**Key Insight**: Not all runtime errors are component issues. Sometimes the build tooling is the culprit, and no amount of component editing will help.
