# Optimization Status

## Original Agent's Suggestions vs. What We've Implemented

### ✅ COMPLETED OPTIMIZATIONS

#### 1. **2-Pass Architecture with LLM-Based Classification**
- **Before**: Multiple LLM calls per frame for planning
- **After**: 1 global planning call → analyzes ALL frames at once
- **Status**: ✅ Implemented in flow-mapper.ts
- **Impact**: Reduced planning from N calls to 1 call
- **LLM Enhancement**: Uses Gemini to classify frames as PAGE/LAYOUT_COMPONENT/SECTION

#### 2. **Smart Routing Based on Classification**
- **Before**: All frames got routes (even headers/footers)
- **After**: Only PAGEs get routes; LAYOUT_COMPONENTs are reusable
- **Status**: ✅ Implemented - orchestrator checks frame type
- **Impact**: Cleaner routing, proper component reuse

#### 3. **Programmatic Shadcn Installation**
- **Before**: Agent had to manually install components
- **After**: Orchestrator installs from global plan automatically
- **Status**: ✅ Implemented in orchestrator.ts:325-365
- **Impact**: Faster, more reliable component setup

#### 4. **Improved Build Prompts**
- **Before**: Generic prompts for each frame
- **After**: Context-aware prompts with shared component info
- **Status**: ✅ Implemented
- **Impact**: Better component reuse, consistent styling

### ⚠️ PARTIALLY COMPLETED / HAS ISSUES

#### 5. **Validation Against Hallucinated Frames**
- **Status**: ⚠️ Implemented but REVEALED A BUG
- **Issue Found**: flow-mapper.ts prompt encourages LLM to hallucinate frames
  - Line 435: "Foundation first" → LLM thinks it needs headers/footers
  - Lines 468-469: Examples mention "headers, footers" → LLM invents them
- **Fix Needed**: Remove problematic prompt instructions
- **Location**: conductor/flow-mapper.ts:410-477

#### 6. **Route Wiring Bug**
- **Status**: ✅ FIXED (just now)
- **Issue**: Used raw frame names with spaces in import paths
- **Fix**: Changed line 730 to use sanitized componentName
- **Location**: conductor/orchestrator.ts:730

### ❌ NOT YET IMPLEMENTED

#### 7. **Token Tracking with Cache Metadata**
- **Status**: ❌ Infrastructure built, NOT wired up
- **What exists**:
  - TokenTracker class (conductor/utils/token-tracker.ts)
  - Logger.tokens() method
- **What's missing**:
  - Extract usageMetadata from Gemini API responses
  - Log cachedContentTokenCount for cache hit analysis
  - Call logger.tokens() after each LLM call
- **Why it matters**:
  - Cached tokens are 10x cheaper ($0.0075 vs $0.075 per 1M)
  - Need to measure cache effectiveness (hit rate %)
  - Optimize prompt structure for better caching

---

## Current Architecture Summary

### Pass 1: Global Planning (1 LLM Call)
```
Flow Mapper
├─ Input: Filtered skeleton (only selected frames)
├─ LLM Call: Analyze ALL frames + classify types
├─ Output:
│  ├─ flows[] - logical groupings
│  ├─ frameClassifications[] - PAGE/LAYOUT_COMPONENT/SECTION
│  └─ primitives[] - shadcn components needed
└─ Orchestrator installs primitives programmatically
```

### Pass 2: Build Each Frame (1 Call Per Frame)
```
For each frame:
  Engine Agent (ReAct Loop)
  ├─ 1 API Call = 1 Session
  ├─ Multiple Turns:
  │  ├─ list_files()
  │  ├─ read_file()
  │  ├─ write_file() × N
  │  └─ finish_task()
  └─ Output: Page + Components
```

### Post-Processing (0 LLM Calls)
```
Orchestrator
├─ Wire routes programmatically
├─ Generate App.tsx
└─ Emit files to frontend
```

---

## What's NOT Changed (Intentionally)

### Per-Frame Multi-Turn Execution
- Each frame still gets 1 LLM call with multiple tool-use turns
- This is optimal because:
  - Single context = better coherence
  - Tool use is efficient (not separate calls)
  - Prompt caching works across turns
- The agent suggested this, we kept it ✅

---

## Next Steps (In Priority Order)

### 🔥 HIGH PRIORITY
1. **Fix Flow Mapper Hallucination Prompt**
   - Remove "Foundation first" instruction
   - Change LAYOUT_COMPONENT examples
   - Add explicit constraint: "ONLY use frames from FIGMA ARCHITECTURE section"
   - Test with single-frame selection

2. **Wire Up Token Tracking**
   - Extract usageMetadata from Gemini responses
   - Log cache hit rates per operation
   - Measure actual cost savings

### 🔄 MEDIUM PRIORITY
3. **Test Full Pipeline**
   - Verify no hallucinated frames
   - Verify correct classifications
   - Verify token logging works

4. **Font Loading from Figma**
   - Extract font-family from Figma text nodes
   - Auto-load Google Fonts or custom fonts
   - Separate issue from optimizations

---

## Performance Impact

### Before Optimizations (from logs)
- Product Detail Page: 188 seconds
- Multiple planning calls + per-frame builds

### After Optimizations (from logs)
- Blog Page (actual): 53 seconds build
- Header (hallucinated): 37 seconds wasted
- Footer (hallucinated): 35 seconds wasted
- Flow mapping: 27 seconds
- **Effective time without bugs**: ~80 seconds (58% faster)
- **With hallucination bug**: 243 seconds (29% SLOWER due to wasted work)

### Expected After Fixes
- Remove hallucinated builds: Save ~70 seconds
- Target: ~80 seconds for similar complexity
- ~58% improvement from original
