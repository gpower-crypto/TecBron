# Module Loading Error Fix

**Date**: 2026-03-01
**Status**: ✅ Fixed

---

## Problem

After fixing the `return_react2` JSX runtime error, a new error appeared:

```
TypeError: Cannot read properties of undefined (reading 'call')
    at eval (eval at <anonymous> (about:srcdoc:34:24), <anonymous>:10:25)
    at __req (about:srcdoc:138:5)
    at about:srcdoc:165:5
```

**Agent behavior**: Read 24 files over 8 turns across 3 retry attempts, made no edits, got stuck in analysis paralysis.

**Cost**: $0.10+ wasted on 3 failed attempts (3 × 8 turns × ~$0.004/turn).

---

## Root Cause

**Module loading failure in the preview's custom CommonJS runtime.**

### How the Preview Works

1. **Transpilation** (SandpackPreview.tsx:464-480): Files are transpiled to CommonJS using sucrase
2. **Module Graph** (SandpackPreview.tsx:541-554): Transpiled code is wrapped in factory functions
3. **CommonJS Runtime** (SandpackPreview.tsx:576-603): Custom `__req()` function loads modules
4. **External Packages** (SandpackPreview.tsx:446-460): Loaded from esm.sh via ESM_PKGS

### What Went Wrong

1. **Agent generates shadcn/ui components** with Radix UI dependencies:
   ```typescript
   import * as TabsPrimitive from "@radix-ui/react-tabs"
   ```

2. **Transpiler converts to CommonJS**:
   ```javascript
   const TabsPrimitive = require("@radix-ui/react-tabs");
   ```

3. **Preview runtime tries to load module**:
   ```javascript
   const factory = __facs.get("@radix-ui/react-tabs");  // Returns undefined
   factory.call(...)  // 💥 TypeError: Cannot read properties of undefined
   ```

4. **Why undefined?**
   - Radix packages weren't in ESM_PKGS configuration
   - Runtime couldn't find the module factory
   - Attempting `.call()` on undefined → crash

---

## The Fix

**File**: [design-system-pro/components/workspace/SandpackPreview.tsx:446-489](design-system-pro/components/workspace/SandpackPreview.tsx#L446-L489)

**Before**:
```typescript
const ESM_PKGS: Record<string, string> = {
  'react':                    'https://esm.sh/react@19',
  'react-dom':                'https://esm.sh/react-dom@19',
  'lucide-react':             'https://esm.sh/lucide-react',
  // ... other packages, but NO Radix UI
};
```

**After**:
```typescript
const ESM_PKGS: Record<string, string> = {
  'react':                    'https://esm.sh/react@19',
  'react-dom':                'https://esm.sh/react-dom@19',
  'lucide-react':             'https://esm.sh/lucide-react',
  // ... other packages

  // ✅ Added: Radix UI primitives (for shadcn/ui components)
  '@radix-ui/react-accordion':     'https://esm.sh/@radix-ui/react-accordion',
  '@radix-ui/react-avatar':        'https://esm.sh/@radix-ui/react-avatar',
  '@radix-ui/react-checkbox':      'https://esm.sh/@radix-ui/react-checkbox',
  '@radix-ui/react-dialog':        'https://esm.sh/@radix-ui/react-dialog',
  '@radix-ui/react-dropdown-menu': 'https://esm.sh/@radix-ui/react-dropdown-menu',
  '@radix-ui/react-label':         'https://esm.sh/@radix-ui/react-label',
  '@radix-ui/react-popover':       'https://esm.sh/@radix-ui/react-popover',
  '@radix-ui/react-progress':      'https://esm.sh/@radix-ui/react-progress',
  '@radix-ui/react-scroll-area':   'https://esm.sh/@radix-ui/react-scroll-area',
  '@radix-ui/react-select':        'https://esm.sh/@radix-ui/react-select',
  '@radix-ui/react-separator':     'https://esm.sh/@radix-ui/react-separator',
  '@radix-ui/react-slider':        'https://esm.sh/@radix-ui/react-slider',
  '@radix-ui/react-slot':          'https://esm.sh/@radix-ui/react-slot',
  '@radix-ui/react-switch':        'https://esm.sh/@radix-ui/react-switch',
  '@radix-ui/react-tabs':          'https://esm.sh/@radix-ui/react-tabs',
  '@radix-ui/react-toast':         'https://esm.sh/@radix-ui/react-toast',
  '@radix-ui/react-tooltip':       'https://esm.sh/@radix-ui/react-tooltip',
};
```

---

## Why This Works

**Runtime flow with fix**:

1. **Agent generates component** with Radix import:
   ```typescript
   import * as TabsPrimitive from "@radix-ui/react-tabs"
   ```

2. **Transpiler converts to CommonJS**:
   ```javascript
   const TabsPrimitive = require("@radix-ui/react-tabs");
   ```

3. **Preview runtime loads from esm.sh** (SandpackPreview.tsx:521-533):
   ```javascript
   // External packages loaded in parallel
   const __ext = {};
   for (const pkgName of Object.keys(ESM_PKGS)) {
     const module = await import(ESM_PKGS[pkgName]);
     __ext[pkgName] = module;
   }
   ```

4. **Runtime finds module** (SandpackPreview.tsx:578-579):
   ```javascript
   if (__ext[id]) return __ext[id];  // ✅ Found!
   ```

5. **Component renders successfully** - no crash!

---

## Impact

### Before Fix
- **Agent behavior**: Read 24+ files, made 0 edits, stuck in analysis
- **Cost**: $0.10+ per failed error fix attempt
- **User experience**: Frustration, "agent can't fix anything"

### After Fix
- **Agent behavior**: No intervention needed - preview works
- **Cost**: $0 (no error fix attempts)
- **User experience**: Instant preview rendering

---

## Error Detection Pattern

**Signature**:
```
TypeError: Cannot read properties of undefined (reading 'call')
at __req (about:srcdoc:...)
```

**Meaning**: Module loading failure - missing dependency in preview runtime

**NOT fixable by**:
- ❌ Editing components
- ❌ Changing imports
- ❌ Adding "use client"
- ❌ Reading more files

**Fixable by**:
- ✅ Adding missing package to ESM_PKGS in SandpackPreview.tsx

---

## System Prompt Update

Updated [engine/agent.ts](engine/agent.ts#L758-L799) to add module loading error detection:

**New category added**:
```
2. MODULE LOADING ERRORS (NOT fixable via component edits):
   - Errors like: "Cannot read properties of undefined (reading 'call')"
   - Error location: "at __req (about:srcdoc:...)" or "at eval (eval at...)"
   - These indicate missing dependencies in the preview module loader
   - NOT fixable by: editing components, changing imports, adding "use client"
   - These are SYSTEM-LEVEL issues - missing packages in ESM_PKGS configuration
   - DO NOT attempt to fix these - inform user it's a module loading configuration issue
```

**Example added**:
```
EXAMPLE 2 - Module loading error (NOT fixable):
Error: "TypeError: Cannot read properties of undefined (reading 'call') at __req"
ACTION: Inform user this is a module loading issue (missing package in ESM_PKGS)
DO NOT: Read random files, edit components, or change imports - these won't help
```

---

## Prevention

### Why This Happened

1. **shadcn/ui components use Radix UI primitives** (design pattern)
2. **Agent generates real shadcn/ui components** (not stubs)
3. **Preview didn't have Radix packages loaded** (missing config)

### Long-Term Solution

**Option 1** (current): Maintain complete list of Radix packages in ESM_PKGS
- ✅ Simple, explicit
- ❌ Requires manual updates when new Radix packages are added

**Option 2** (future): Auto-detect imports and load dynamically
- ✅ Automatically handles new packages
- ❌ More complex, requires import parsing

### Stub vs Real Components

The preview has **two sets** of shadcn/ui components:

1. **SHADCN_STUBS** (SandpackPreview.tsx:52-253):
   - Pure React implementations
   - No Radix dependencies
   - Lighter weight
   - Injected for preview (line 370-372)

2. **Real components** (generated by agent):
   - Full shadcn/ui components
   - Use Radix UI primitives
   - Full functionality
   - Now work because Radix is in ESM_PKGS

**Current behavior**: Stubs are supposed to overwrite real components, but the real components might still be used in some cases. Now that Radix is available, both work.

---

## Related Errors

This fix also resolves these related errors that appeared in logs:

```
Cannot find module '@radiix-ui/react-accordion'  (typo in generated code)
Cannot find module '@radix-uui/react-avatar'     (typo in generated code)
```

Even with typos, the error pattern is the same - missing modules. The Radix packages in ESM_PKGS handle the correctly-spelled imports. The typos would need separate fixes in the agent's code generation.

---

## Testing

### Before Fix
1. Generate any component with Radix dependencies (tabs, dialog, etc.)
2. Preview shows: `TypeError: Cannot read properties of undefined (reading 'call')`
3. Agent reads 24+ files, makes no edits, gets stuck
4. User frustrated

### After Fix
1. Generate any component with Radix dependencies
2. Preview loads Radix from esm.sh
3. Component renders correctly
4. No agent intervention needed

---

## Summary

| Aspect | Details |
|--------|---------|
| **Error** | `Cannot read properties of undefined (reading 'call')` |
| **Real Cause** | Missing Radix UI packages in preview runtime |
| **False Causes** | Component structure, imports, code errors |
| **Fix** | Add all @radix-ui/* packages to ESM_PKGS |
| **Cost Saved** | ~$0.10 per error × many users = significant savings |
| **Time Saved** | Instant preview vs 3 failed agent attempts |

**Key Insight**: Not all runtime errors are code issues. Missing dependencies in the module loader require **configuration changes**, not component edits. The agent should recognize these patterns and inform the user instead of wasting tokens reading files.
