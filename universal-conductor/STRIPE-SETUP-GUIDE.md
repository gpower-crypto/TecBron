# Stripe Setup Guide - Credit Top-Up Product

**Status**: ⚠️ **ACTION REQUIRED**
**Date**: 2026-03-02

---

## 🚨 Critical Next Step

You need to create a new Stripe product for one-time credit purchases before users can buy additional credits.

---

## Steps to Complete Setup

### 1. Login to Stripe Dashboard

Go to: https://dashboard.stripe.com

### 2. Create New Product

**Navigation**: Products → Click "+ Add Product"

**Product Details**:
- **Name**: `Credit Top-Up`
- **Description**: `$5 credit pack for additional AI generations`
- **Type**: One-time payment (NOT recurring/subscription)

**Pricing**:
- **Price**: `$5.00 USD`
- **Billing period**: `One-time`
- **Payment type**: One-time

**After Creating**:
- Copy the **Price ID** (starts with `price_...`)

### 3. Add Price ID to Environment Variables

Add this line to your `.env` file:

```env
STRIPE_CREDIT_TOPUP_PRICE_ID=price_xxxxxxxxxxxxxxxxxxxxx
```

Replace `price_xxxxxxxxxxxxxxxxxxxxx` with the actual Price ID from Stripe.

### 4. Restart Backend Server

After adding the environment variable:

```bash
# Restart your backend to load the new env variable
npm run dev  # or whatever command you use
```

---

## Verification

### Test the Flow

1. **Free User Test**:
   - Login as free tier user (no subscription)
   - Run out of credits (balance < $0.40)
   - Click "Add Credits"
   - Should redirect to **subscription** checkout ($12/month)

2. **Builder User Test**:
   - Login as builder tier user (has subscription)
   - Run out of monthly credits
   - Click "Add Credits"
   - Should redirect to **credit top-up** checkout ($5 one-time)
   - After payment, $5 should be added to balance

3. **Webhook Test**:
   - Complete a test purchase
   - Check Stripe webhook logs: https://dashboard.stripe.com/test/webhooks
   - Verify `checkout.session.completed` event was received
   - Check user's balance in database - should have increased by $5

---

## Environment Variables Checklist

Make sure you have all these in your `.env`:

```env
# Existing (should already be set)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_BUILDER_PRICE_ID=price_...  # Monthly subscription ($12)

# NEW (needs to be added)
STRIPE_CREDIT_TOPUP_PRICE_ID=price_...  # One-time credit pack ($5)
```

---

## How It Works

### User Flow

**Free Tier User (No Subscription)**:
```
Balance < $0.40
  ↓
Click "Add Credits"
  ↓
Routes to: /api/payment/checkout (subscription)
  ↓
Stripe Checkout: $12/month Builder Plan
  ↓
Webhook: checkout.session.completed (mode: subscription)
  ↓
Set tier = 'builder', balance = $12.00
```

**Builder Tier User (Has Subscription)**:
```
Balance < $0.40
  ↓
Click "Add Credits"
  ↓
Routes to: /api/payment/checkout/credits (one-time)
  ↓
Stripe Checkout: $5 Credit Pack
  ↓
Webhook: checkout.session.completed (mode: payment)
  ↓
Add $5 to current balance
```

### Code Changes Made

**Backend**:
1. ✅ Added `createCreditTopupSession()` in [stripe-service.ts](conductor/payment/stripe-service.ts)
2. ✅ Added `POST /checkout/credits` route in [routes.ts](conductor/payment/routes.ts)
3. ✅ Updated webhook handler to process one-time payments

**Frontend**:
1. ✅ Updated `handleAddCredits` in [ProjectDetails.tsx](design-system-pro/pages/ProjectDetails.tsx)
2. ✅ Routes to correct checkout based on `tier` (builder vs free)
3. ✅ All credit warnings and error messages already use this function

---

## Testing Checklist

After Stripe setup:

- [ ] Environment variable `STRIPE_CREDIT_TOPUP_PRICE_ID` added
- [ ] Backend restarted with new env variable
- [ ] Free user with low balance clicks "Add Credits" → subscription checkout
- [ ] Builder user with low balance clicks "Add Credits" → credit top-up checkout
- [ ] Complete test purchase of $5 credit pack
- [ ] Verify webhook received in Stripe dashboard
- [ ] Verify $5 added to user's balance in database
- [ ] Verify user can generate after adding credits
- [ ] Monthly subscription renewal still resets balance to $12

---

## Price Calculation Example

**Scenario**: Builder user starts month with $12, uses $11.50, buys $5 pack

```
Month start:        $12.00  (subscription reset)
After 29 generations: $0.50  (spent $11.50)
Buys credit pack:   $5.50   (added $5.00)
Generates more:     $4.10   (spent $1.40)
Next month reset:   $12.00  (loses remaining $4.10)
```

**Key Point**: Purchased credits don't roll over - use them within the month!

---

## Troubleshooting

### Error: "STRIPE_CREDIT_TOPUP_PRICE_ID is undefined"
- **Fix**: Add the price ID to `.env` and restart backend

### Builder user sees subscription checkout instead of credit checkout
- **Check**: Frontend routing logic in ProjectDetails.tsx
- **Verify**: User's tier is actually 'builder' (check database or /credit-status API)

### Webhook not processing payment
- **Check**: Stripe webhook logs for errors
- **Verify**: `session.mode === 'payment'` branch is executing
- **Debug**: Add console.log in webhook handler

### Credits not added after purchase
- **Check**: Database `profiles.credit_balance` column
- **Verify**: Webhook received `checkout.session.completed` event
- **Look**: Backend logs for webhook processing

---

## Support

If you encounter issues:
1. Check Stripe webhook logs: https://dashboard.stripe.com/test/webhooks
2. Check backend console logs for webhook processing
3. Verify all environment variables are set correctly
4. Test with Stripe's test cards: https://stripe.com/docs/testing

---

## Summary

✅ **Code is ready** - All backend and frontend changes complete
⏳ **Manual setup needed** - Create Stripe product and add price ID to .env
🧪 **Testing required** - Verify both free and builder user flows work

Once you complete the Stripe product setup and add the price ID, the credit top-up system will be fully functional!
