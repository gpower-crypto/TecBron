# Credit Top-Up System

**Date**: 2026-03-02
**Status**: 🚧 In Progress

---

## Problem

Users with existing Builder subscriptions cannot buy additional credits because:
- Current `/checkout` endpoint only creates subscription checkouts
- Throws error: "You already have an active subscription"
- No way to do one-time credit purchases

---

## Solution: Dual Checkout System

### 1. **Subscription Checkout** (Existing)
- Route: `POST /api/payment/checkout`
- For: New users without subscription
- Product: Builder Plan ($12/month recurring)
- Mode: `subscription`
- Credits: $12.00/month (resets monthly)

### 2. **Credit Top-Up Checkout** (New)
- Route: `POST /api/payment/checkout/credits`
- For: Existing users who need more credits
- Product: Credit Pack ($5 one-time)
- Mode: `payment`
- Credits: $5.00 added to balance (one-time)

---

## Stripe Setup Required

### Create New Product in Stripe Dashboard

**Product Name**: Credit Top-Up
**Description**: $5 credit pack for additional generations
**Type**: One-time payment (not recurring)

**Price**:
- Amount: $5.00 USD
- Billing: One-time
- Price ID: Will be stored as `STRIPE_CREDIT_TOPUP_PRICE_ID` in .env

### Environment Variable

Add to `.env`:
```env
STRIPE_CREDIT_TOPUP_PRICE_ID=price_xxxxxxxxxxxxx
```

---

## Implementation Plan

### Backend Changes

#### 1. **stripe-service.ts**
Add new function:
```typescript
export async function createCreditTopupSession(userId: string, amount: number = 5)
```

Features:
- Mode: `payment` (not subscription)
- Line item: Credit top-up price
- Metadata: `{ userId, creditAmount: 5 }`
- Success URL: `/settings?payment=success&type=credits`

#### 2. **routes.ts**
Add new endpoint:
```typescript
router.post('/checkout/credits', requireAuth, async (req, res) => {
  const amount = req.body.amount || 5; // Default $5
  const url = await createCreditTopupSession(req.user!.id, amount);
  res.json({ url });
});
```

#### 3. **handleWebhook**
Update `checkout.session.completed` handler:
```typescript
// Check session.mode to differentiate subscription vs payment
if (session.mode === 'subscription') {
  // Existing subscription logic
} else if (session.mode === 'payment') {
  // New: Add credits to balance
  const creditAmount = session.metadata?.creditAmount || 5;
  await supabase
    .from('profiles')
    .update({
      credit_balance: supabase.raw(`credit_balance + ${creditAmount}`)
    })
    .eq('id', userId);
}
```

### Frontend Changes

#### 1. **ProjectDetails.tsx**
Update `handleAddCredits`:
```typescript
const handleAddCredits = async () => {
  // Check if user has subscription
  const endpoint = tier === 'builder'
    ? '/api/payment/checkout/credits'  // One-time credit purchase
    : '/api/payment/checkout';          // Subscription

  const response = await fetch(`${API_URL}${endpoint}`, ...);
  // Redirect to Stripe
};
```

#### 2. **Settings.tsx**
Update upgrade button logic:
```typescript
// Free tier: Show "Upgrade to Builder" (subscription)
// Builder tier: Show "Buy More Credits" (one-time)
```

---

## User Flows

### Flow 1: Free User Runs Out of Credits
1. User has $0.05 balance, tier = 'free'
2. Sees low balance warning
3. Clicks "Add Credits"
4. Routes to `/checkout` (subscription)
5. Gets Builder plan: $12/month + $12 initial credits
6. Monthly renewal resets to $12

### Flow 2: Builder User Runs Out of Credits
1. User has $0.10 balance, tier = 'builder'
2. Sees low balance warning
3. Clicks "Add Credits"
4. Routes to `/checkout/credits` (one-time)
5. Pays $5, gets $5 added to current balance
6. Can buy multiple times per month
7. Monthly renewal still resets to $12 (purchased credits are separate)

**Important**: Top-up credits should be **additive**, not reset on renewal.

---

## Credit Tracking

### Current Balance Types

Need to track two types of credits:

1. **Subscription Credits**: $12/month (resets monthly)
2. **Top-Up Credits**: One-time purchases (persistent)

**Option A** (Simple - Recommended):
- Single `credit_balance` column
- Top-ups add to current balance
- Monthly renewal resets to $12 (loses any unused subscription credits)
- Top-up credits are NOT preserved (simplest, user knows to use within month)

**Option B** (Complex):
- Two columns: `subscription_credits` and `topup_credits`
- Deduct from subscription credits first, then top-ups
- Monthly renewal: reset subscription_credits to $12, preserve topup_credits
- More complex billing logic

**Chosen**: Option A (simpler, clearer to users)

---

## Testing Checklist

- [ ] Free user clicks "Add Credits" → routes to subscription checkout
- [ ] Builder user clicks "Add Credits" → routes to credit top-up checkout
- [ ] One-time payment of $5 adds $5 to balance
- [ ] Builder user can buy multiple credit packs
- [ ] Subscription renewal still resets balance to $12
- [ ] Webhook processes both subscription and payment events
- [ ] Success redirect shows correct message for each type
- [ ] Settings page shows correct button based on tier

---

## Pricing Options (Future)

Could offer multiple top-up amounts:
- $5 for $5 credits
- $10 for $10 credits (maybe with bonus?)
- $25 for $25 credits (with bonus?)

For now: Single $5 product to keep it simple.

---

## Next Steps

1. ✅ Create Stripe product for $5 credit top-up
2. ⏳ Implement `createCreditTopupSession` in stripe-service.ts
3. ⏳ Add `/checkout/credits` endpoint in routes.ts
4. ⏳ Update webhook handler for payment mode
5. ⏳ Update frontend to route to correct checkout
6. ⏳ Test end-to-end flow
7. ⏳ Update documentation

