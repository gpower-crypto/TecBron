# Usage-Based Billing Integration Guide

This document explains how to integrate the new usage-based billing system into Universal Conductor.

---

## 📋 Overview

**Model:** Prepaid wallet with usage-based deduction (like Anthropic Claude Pro, Cursor, Replit Core)

**Key Principles:**
- Credits = Dollars (1:1)
- Subscription = Prepaid monthly wallet ($12/month = $12.00 balance)
- Internal metering: Track actual API costs, apply 1.7x markup
- Guardrails: $0.40 minimum, $3.00 maximum per generation
- User sees: Balance decreasing, not per-action costs

---

## 🗄️ Step 1: Run Database Migration

```bash
# Connect to your Supabase database
psql $DATABASE_URL -f supabase/migrations/20260227_usage_billing.sql

# Or via Supabase CLI
supabase db push
```

**What this does:**
- Migrates `credits_remaining` (integer) → `credit_balance` (decimal)
- Enhances `usage` table with cost tracking columns
- Creates `deduct_usage_cost` RPC function
- Creates `get_user_credit_status` helper function

---

## 🔧 Step 2: Update Engine Agent (Cost Tracking)

**File:** `engine/agent.ts`

Find the section where usage_metadata is logged (around line 183-237):

```typescript
// EXISTING CODE - already tracks tokens per turn
if (latestMessage.usage_metadata && messageType === 'ai') {
    turnNumber++;
    const usage = latestMessage.usage_metadata;
    const inputTokens = usage.input_tokens || 0;
    const outputTokens = usage.output_tokens || 0;
    const cachedTokens = usage.input_token_details?.cache_read || 0;

    // ... existing logging code ...

    // ✅ ADD THIS: Track cost for billing
    if (context.costTracker) {
        context.costTracker.trackTurn({
            model: 'gemini-3-flash-preview', // or get from this.model
            inputTokens,
            outputTokens,
            cachedTokens
        });
    }
}
```

**Update the `run()` method signature:**

```typescript
async run(task: string, context: {
    registry?: string[];
    fileKey?: string;
    sessionId?: string;
    disableHistory?: boolean;
    onFileGenerated?: (file: { path: string; content: string }) => void;
    onProgress?: (msg: string) => void;
    logger?: any;
    signal?: AbortSignal;
    recursionLimit?: number;
    journeyTracker?: JourneyTracker;
    costTracker?: GenerationCostTracker;  // ✅ ADD THIS
} = {}) {
    // ... existing code ...
}
```

---

## 🔌 Step 3: Update Stream Endpoint (Billing Integration)

**File:** `conductor/stream-endpoint.ts`

```typescript
import { GenerationCostTracker } from './utils/cost-tracker.js';
import { deductUsageCost, checkSufficientBalance } from './payment/usage-billing.js';

router.post('/api/generate/stream', requireAuth, async (req, res) => {
    const { prompt, figmaFileKey, figmaFrameIds } = req.body;
    const userId = req.user!.id;

    // ✅ STEP 1: Check minimum balance before starting
    const balanceCheck = await checkSufficientBalance(userId);
    if (!balanceCheck.sufficient) {
        return res.status(402).json({
            error: 'Insufficient balance',
            balance: balanceCheck.balance,
            required: balanceCheck.required,
            message: 'Add credits to continue building'
        });
    }

    // ✅ STEP 2: Initialize cost tracker
    const costTracker = new GenerationCostTracker();

    // ✅ STEP 3: Run generation with cost tracking
    try {
        // ... existing generation logic ...

        // Pass costTracker to orchestrator/agent
        await orchestrator.execute({
            // ... existing params ...
            costTracker  // Pass to agent via context
        });

        // ✅ STEP 4: After generation completes, deduct actual cost
        const generationType = figmaFileKey ? 'figma' : 'quick';
        const frameCount = figmaFrameIds?.length || 1;
        const apiCost = costTracker.getTotalApiCost();

        const billing = await deductUsageCost(userId, apiCost, {
            generationType,
            framesProcessed: frameCount,
            projectId: sessionId,
            costBreakdown: costTracker.getBreakdown()
        });

        // ✅ STEP 5: Return success with balance update
        res.json({
            success: true,
            ...generationResult,
            billing: {
                charged: billing.chargedAmount,
                balance: billing.remainingBalance,
                unlimited: billing.unlimited
            }
        });

    } catch (error: any) {
        console.error('Generation error:', error);
        res.status(500).json({ error: error.message });
    }
});
```

---

## 🔗 Step 4: Update Middleware (Balance Check)

**File:** `conductor/payment/middleware.ts`

Replace the existing `requireCredits` function:

```typescript
import { checkSufficientBalance } from './usage-billing.js';

export async function requireCredits(req: Request, res: Response, next: NextFunction) {
    if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    const balanceCheck = await checkSufficientBalance(req.user.id);

    if (!balanceCheck.sufficient) {
        return res.status(402).json({
            error: 'Insufficient balance',
            balance: balanceCheck.balance,
            required: balanceCheck.required,
            message: 'Add credits to continue building'
        });
    }

    next();
}
```

---

## 💳 Step 5: Update Stripe Webhook (Add Credits)

**File:** `conductor/payment/stripe-service.ts`

Update the `invoice.payment_succeeded` handler to add dollars to balance:

```typescript
case 'invoice.payment_succeeded': {
    const invoice = event.data.object as any;

    if (invoice.subscription) {
        // Monthly subscription payment → add $12 to balance
        await supabase
            .from('profiles')
            .update({
                credit_balance: supabase.raw('credit_balance + 12.00'),
                subscription_tier: 'builder',
                updated_at: new Date().toISOString()
            })
            .eq('stripe_customer_id', invoice.customer);

        logger.info(`✅ Added $12.00 credit balance for subscription renewal`);
    }
    break;
}
```

---

## 📊 Step 6: Frontend Integration

### Display Balance

```typescript
// In your dashboard/header component
const { data: status } = await fetch('/api/user/credit-status').then(r => r.json());

<div className="credit-balance">
    {status.tier === 'pro' ? (
        <span>Unlimited</span>
    ) : (
        <>
            <div className="progress-bar">
                <div style={{ width: `${(status.balance / 12) * 100}%` }} />
            </div>
            <span>${status.balance.toFixed(2)} remaining</span>
        </>
    )}
</div>
```

### After Generation

```typescript
// Update balance in UI after each generation
const result = await fetch('/api/generate/stream', { ... });
const data = await result.json();

if (data.billing) {
    // Update UI with new balance
    setBalance(data.billing.balance);

    // Optional: Show toast
    if (!data.billing.unlimited) {
        toast.info(`Used $${data.billing.charged.toFixed(2)} | $${data.billing.balance.toFixed(2)} remaining`);
    }
}
```

---

## 🧪 Testing

### Test Balance Deduction

```bash
# 1. Start with fresh user ($1.00 balance)
# 2. Generate quick project ($0.60 deducted)
# 3. Check balance: should be $0.40
# 4. Try another generation: should fail (insufficient balance)

# SQL: Check usage log
SELECT
    generation_type,
    frames_processed,
    api_cost_usd,
    charged_amount_usd,
    markup_multiplier,
    created_at
FROM usage
WHERE user_id = '<user-uuid>'
ORDER BY created_at DESC
LIMIT 5;
```

### Test Pro Users

```bash
# 1. Upgrade user to 'pro' tier
UPDATE profiles SET subscription_tier = 'pro' WHERE id = '<user-uuid>';

# 2. Generate multiple projects
# 3. Check: balance should not decrease
# 4. Check: usage table should still log (for analytics)
```

---

## 📈 Pricing Summary (Internal)

**Model Costs** (Production API - Per 1M Tokens):
- Gemini 3 Flash Preview: $0.50 / $3.00 (primary model)
- Gemini 2.5 Flash: $0.30 / $2.50 (planning/flow mapping)
- Gemini 2.5 Flash-Lite: $0.10 / $0.40 (lightweight fallback)
- Gemini 2.0 Flash: $0.10 / $0.40 (backup)
- Gemini 2.5 Pro: $1.25 / $10.00 (NOT used by default)

### Production Cost Estimates

Based on actual token usage with 2.5 Flash for planning + 3 Flash Preview for generation:

| Generation Type | API Cost Range | Charged Range | Examples |
|----------------|----------------|---------------|----------|
| Quick (simple) | $0.30-$0.50 | $0.51-$0.85 | Button, card, hero section |
| Quick (complex) | $0.50-$0.80 | $0.85-$1.36 | Dashboard, multi-section |
| Figma (1 frame) | $0.60-$0.90 | $1.36-$1.87 | Single page with orchestration |
| Figma (3 frames) | $1.20-$1.80 | $2.38-$3.40 | Multi-page site |
| Figma (5 frames) | $1.80-$2.50 | $3.40-$4.59 | Medium app |
| Figma (10+ frames) | $2.50-$3.50 | $4.59-$5.00 (capped) | Large dashboard |

**Cost Breakdown**:
- Planning (Flow Mapper): ~$0.10-$0.20 per job (2.5 Flash @ $0.30/$2.50)
- Generation (Main Agent): ~$0.40-$0.70 per simple / $1.50-$3.00 per complex (3 Flash Preview @ $0.50/$3.00)
- Figma Overhead: $0.20 (parsing, registry, routing)

**Formula:**
```
charged = max(
    $0.40,                           // Floor (protects margins on small jobs)
    min(
        (apiCost + overhead) × 1.7,  // 70% margin
        $5.00                        // Cap (protects heavy builds)
    )
)

overhead = $0.20 for Figma, $0 for quick
```

### Margin Analysis

**Typical margins** (after 1.7x markup):
- Quick builds: 50-70% gross margin
- Figma (1-3 frames): 55-65% gross margin
- Figma (5+ frames): 45-55% gross margin (cap protection)

**Why this works**:
- $0.40 minimum protects margins on small jobs
- $5.00 cap prevents runaway costs from orchestration loops
- 1.7x markup = 70% target margin before overhead
- Sustainable for scaling with real API costs

---

## 🔒 Security Notes

- RPC function uses `SECURITY DEFINER` - runs with elevated privileges
- Balance checks use `FOR UPDATE` row locks - prevents race conditions
- Pro users skip deduction but still log usage - for analytics
- Cap prevents runaway costs from orchestration loops

---

## 🚀 Next Steps

1. ✅ Run database migration
2. ✅ Add cost tracking to agent
3. ✅ Integrate billing in stream endpoint
4. ✅ Update middleware
5. ✅ Update Stripe webhook
6. ✅ Build frontend balance display
7. Test with real generations
8. Monitor margins via usage table analytics

---

## 📞 Support

If you encounter issues:
1. Check logs: `logs/conductor-*.log`
2. Check database: `SELECT * FROM usage ORDER BY created_at DESC LIMIT 10`
3. Verify RPC function: `SELECT * FROM pg_proc WHERE proname = 'deduct_usage_cost'`
