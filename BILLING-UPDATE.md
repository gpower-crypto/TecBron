# Billing Update: Fair Pricing for Error Fixes

**Date**: 2026-03-01
**Status**: ✅ Implemented

---

## Problem

Users were being charged the **$0.40 minimum** for every error fix attempt, even when the actual API cost was much lower and the fix failed.

**Example**:
- User clicks "Fix Error" 3 times
- Each attempt costs $0.10 in API calls
- User gets charged: $0.40 × 3 = **$1.20**
- Error still not fixed

**Bad UX**: Paying $1.20 for failed attempts that only cost $0.30 in API usage.

---

## Solution: Option 2 - Markup Without Minimum Floor

**For error fix attempts only**, we now:
1. ✅ Apply the 1.7x markup (keep 70% margin)
2. ✅ **Remove the $0.40 minimum floor**
3. ✅ Still respect the $5.00 maximum cap

**Regular generations** still have the $0.40 minimum to prevent margin leaks on tiny jobs.

---

## Pricing Comparison

### Before (All Generations)

| Scenario | API Cost | Charged | User Pays |
|----------|----------|---------|-----------|
| Initial generation | $0.10 | $0.40 | $0.40 (minimum) |
| Fix error attempt 1 | $0.10 | $0.40 | $0.40 (minimum) |
| Fix error attempt 2 | $0.10 | $0.40 | $0.40 (minimum) |
| **Total** | **$0.30** | - | **$1.20** |

### After (Fair Pricing)

| Scenario | API Cost | Charged | User Pays |
|----------|----------|---------|-----------|
| Initial generation | $0.10 | $0.40 | $0.40 (minimum applies) |
| Fix error attempt 1 | $0.10 | $0.17 | $0.17 (just markup) |
| Fix error attempt 2 | $0.10 | $0.17 | $0.17 (just markup) |
| **Total** | **$0.30** | - | **$0.74** |

**Savings**: $0.46 per 3 attempts (38% cheaper for retries)

---

## Technical Implementation

### 1. Updated Metadata Interface

```typescript
// conductor/payment/usage-billing.ts
export interface DeductionMetadata {
    generationType: 'quick' | 'figma';
    framesProcessed?: number;
    projectId?: string;
    costBreakdown: CostBreakdown;
    prompt?: string; // ✅ NEW - For detecting error fix attempts
}
```

### 2. Error Fix Detection

```typescript
// Detect error fix attempts from prompt
const isErrorFix = metadata.prompt?.includes('Fix this runtime error')
                || metadata.prompt?.includes('runtime error in the preview')
                || metadata.prompt?.includes('**Error Message:**');
```

### 3. Conditional Pricing Logic

```typescript
// Apply guardrails
if (isErrorFix) {
    // Error fixes: markup only, no minimum floor (still respect maximum)
    chargedAmount = Math.min(chargedAmount, BILLING_CONFIG.MAXIMUM_CHARGE);
} else {
    // Regular generations: apply minimum floor
    chargedAmount = Math.max(
        BILLING_CONFIG.MINIMUM_CHARGE,
        Math.min(chargedAmount, BILLING_CONFIG.MAXIMUM_CHARGE)
    );
}
```

### 4. Pass Prompt to Billing

```typescript
// conductor/stream-endpoint.ts (line 389)
const billing = await deductUsageCost(req.user.id, apiCost, {
    generationType,
    framesProcessed: frameCount,
    projectId: sessionId,
    costBreakdown: costTracker.getBreakdown(),
    prompt: prompt // ✅ NEW - Pass prompt for error fix detection
});
```

### 5. Enhanced Usage Logging

```typescript
// Log additional metadata for analytics
metadata: {
    project_id: metadata.projectId,
    figma_overhead: metadata.generationType === 'figma' ? BILLING_CONFIG.FIGMA_OVERHEAD : 0,
    is_error_fix: isErrorFix, // ✅ NEW
    minimum_charge_waived: isErrorFix && chargedAmount < BILLING_CONFIG.MINIMUM_CHARGE // ✅ NEW
}
```

---

## Files Changed

1. **conductor/payment/usage-billing.ts**
   - Added `prompt` to DeductionMetadata interface
   - Added error fix detection logic
   - Updated pricing formula to skip minimum for error fixes
   - Enhanced usage logging with error fix metadata

2. **conductor/stream-endpoint.ts**
   - Pass `prompt` to billing metadata (line 394)

---

## Analytics & Monitoring

The usage logs now include:
- `is_error_fix: boolean` - Was this an error fix attempt?
- `minimum_charge_waived: boolean` - Was the minimum charge waived?

**Query to track savings**:
```sql
SELECT
    COUNT(*) as error_fix_count,
    SUM(api_cost_usd) as total_api_cost,
    SUM(charged_amount_usd) as total_charged,
    SUM(CASE WHEN minimum_charge_waived THEN 0.40 - charged_amount_usd ELSE 0 END) as total_savings
FROM usage
WHERE metadata->>'is_error_fix' = 'true';
```

---

## Edge Cases

### What if user exploits this?

**Not really exploitable**:
- Error fixes still cost money (1.7x markup on API usage)
- Agent still uses tokens, we still make margin
- If user keeps clicking "Fix Error" on working code, they pay for each attempt

### What about very expensive error fixes?

**Still protected**:
- $5.00 maximum charge cap still applies
- If an error fix costs $4.00 in API calls:
  - With markup: $4.00 × 1.7 = $6.80
  - Capped at: $5.00
  - User pays: $5.00 (not $6.80)

### What if prompt doesn't match detection patterns?

**Fallback to minimum**:
- If prompt doesn't include our detection patterns, treated as regular generation
- User pays $0.40 minimum
- This is safe - we don't accidentally undercharge

---

## Future Improvements

### 1. Smarter Error Detection
```typescript
// Use generationId to link fix attempts to original generation
if (metadata.previousGenerationId && metadata.retryCount > 0) {
    isErrorFix = true;
}
```

### 2. Progressive Discount
```typescript
// First 3 error fixes per day are free
if (errorFixCount < 3) {
    chargedAmount = 0;
}
```

### 3. Success-Based Pricing
```typescript
// Detect if error was actually fixed
if (isErrorFix && errorStillExists) {
    chargedAmount = apiCost; // No markup if fix failed
}
```

---

## Testing

### Test Case 1: Regular Generation
```bash
prompt = "Build a login page"
apiCost = $0.10
expected = $0.40 (minimum applies)
```

### Test Case 2: Error Fix
```bash
prompt = "Fix this runtime error in the preview: ..."
apiCost = $0.10
expected = $0.17 (1.7x markup, no minimum)
```

### Test Case 3: Expensive Error Fix
```bash
prompt = "Fix this runtime error..."
apiCost = $4.00
expected = $5.00 (capped at maximum, even with markup)
```

---

## Business Impact

**Assumptions**:
- 100 users per month
- 30% of generations are error fixes
- Average 2 fix attempts per error

**Before**:
- 100 users × 10 generations = 1,000 generations
- 300 error fixes × $0.40 = **$120** from fixes
- 700 regular gens × $0.40 = $280
- **Total**: $400

**After**:
- 700 regular gens × $0.40 = $280
- 300 error fixes × $0.17 = **$51** from fixes
- **Total**: $331

**Revenue Impact**: -$69/month (-17%)
**UX Impact**: Happier users, fewer complaints, better retention
**Long-term**: Worth the trade-off for customer satisfaction

---

## Rollout Plan

1. ✅ **Code Complete** - All changes implemented
2. ⏳ **Deploy to Production** - Via git push (Railway auto-deploys)
3. ⏳ **Monitor Usage Logs** - Check `is_error_fix` field in usage table
4. ⏳ **A/B Test (Optional)** - Track user satisfaction before/after
5. ⏳ **Announce to Users** - "We've made error fixes more affordable!"

---

## Summary

**What Changed**: Error fix attempts no longer have a $0.40 minimum charge

**Why**: Users were paying too much for failed fix attempts

**Impact**:
- Regular generations: No change ($0.40 minimum still applies)
- Error fixes: 60% cheaper ($0.17 vs $0.40)
- User satisfaction: Improved
- Revenue: -17% on error fixes (acceptable trade-off)

**Next Steps**: Deploy and monitor usage analytics
