# Credit UX Improvements

**Date**: 2026-03-02
**Status**: ✅ Implemented

---

## **Problem**

When users run out of credits, they experience:
- Abrupt error: "Server error: HTTP 402" with no context
- No clear path to add credits
- Confusion about what went wrong
- Frustration from failed generations

---

## **Solution: 3-Tier UX Flow**

### **1. Proactive Warning (Before Generation)**

**When**: User opens project and balance < $0.40

**What shows**: `LowBalanceWarning` component above the input

```
⚠️ Low Balance
You have $0.15 remaining. Add at least $0.25 to continue building.

[Add Credits]  [×]
```

**Features**:
- **Non-blocking** - User can still type and click generate
- When generate clicked with low balance, shows credit error in chat
- Dismissible (but reappears after refresh)
- Clear shortfall calculation
- Direct "Add Credits" button triggers Stripe checkout

**Files**:
- [design-system-pro/components/shared/LowBalanceWarning.tsx](design-system-pro/components/shared/LowBalanceWarning.tsx) (new)
- [design-system-pro/hooks/useUserBalance.ts](design-system-pro/hooks/useUserBalance.ts) (new)
- [design-system-pro/pages/ProjectDetails.tsx](design-system-pro/pages/ProjectDetails.tsx#L1515-L1523) (integration)

---

### **2. Friendly Error (When Generate Clicked with Insufficient Balance)**

**When**: User clicks Generate and backend returns HTTP 402

**What shows**: `InsufficientCreditsMessage` in chat (not error toast)

```
💰 Insufficient Balance

Current Balance: $0.15
Required Minimum: $0.40
Add at least: $0.25

[Add Credits →]  [Learn More]

💡 Credits = Dollars (1:1). Minimum $0.40 per generation ensures quality results.
```

**Features**:
- Shows exact balance info from backend
- Prominent upgrade CTA
- Helpful explanation
- No scary error toast
- Refreshes balance and shows warning again

**Files**:
- [design-system-pro/components/chat/InsufficientCreditsMessage.tsx](design-system-pro/components/chat/InsufficientCreditsMessage.tsx) (new)
- [design-system-pro/hooks/useGenerateStream.ts](design-system-pro/hooks/useGenerateStream.ts#L121-L138) (402 parsing)
- [design-system-pro/pages/ProjectDetails.tsx](design-system-pro/pages/ProjectDetails.tsx#L945-L975) (error handling)

---

### **3. Backend Error Handling (Already Implemented)**

**When**: Balance checked before generation starts

**What happens**: Middleware returns structured error

```json
{
  "error": "Insufficient balance",
  "balance": 0.15,
  "required": 0.40,
  "message": "Add credits to continue building"
}
```

**Files**:
- [conductor/payment/middleware.ts](conductor/payment/middleware.ts#L10-L28)
- [conductor/payment/usage-billing.ts](conductor/payment/usage-billing.ts#L185-L215)

---

## **Implementation Details**

### **1. New Components**

#### **LowBalanceWarning** (Inline Warning Above Input)
- Compact warning banner
- Shows current balance and shortfall
- Dismissible but reappears when needed
- Amber/orange color scheme (warning, not error)

#### **InsufficientCreditsMessage** (Chat Message)
- Full-featured card in chat
- Detailed balance breakdown
- Prominent upgrade CTA
- Links to billing and docs
- Gradient background (visually distinct)

### **2. New Hooks**

#### **useUserBalance**
- Fetches user's credit balance from database
- Checks if balance >= $0.40 minimum
- Handles Pro users (unlimited)
- Provides refresh function
- Auto-loads on component mount

### **3. Frontend Updates**

#### **useGenerateStream Hook**
- Catches HTTP 402 responses
- Parses JSON error body
- Sends structured `SSEErrorEvent` with:
  - `errorType: 'insufficient_credits'`
  - `balance: number`
  - `required: number`
  - `message: string`

#### **ProjectDetails Page**
- Imports new components and hooks
- Shows `LowBalanceWarning` when `!sufficient && showLowBalanceWarning`
- Handles `credit_error` message type in error handler
- Refreshes balance after credit errors
- Renders `InsufficientCreditsMessage` in chat
- Added `handleAddCredits` function that calls `/api/payment/checkout` endpoint
- Redirects to Stripe checkout when "Add Credits" clicked
- `handleSendMessage` checks balance and shows InsufficientCreditsMessage in chat
- Routes to correct checkout: `/checkout/credits` for builder tier, `/checkout` for free tier
- Input NOT disabled - user can type and click generate
- Credit error shown as chat message (not toast, not input blocking)

#### **ChatMessageData Type**
- Added `'credit_error'` to message types
- Added `balance?: number` field
- Added `required?: number` field

---

## **User Flow Example**

### **Scenario: User with $0.15 Balance**

1. **Opens project**
   - `useUserBalance` checks balance
   - Shows: "⚠️ Low Balance - You have $0.15 remaining..."
   - User can still type in input

2. **Types "Build a dashboard" and clicks Generate**
   - `handleSendMessage` checks balance client-side
   - Shows `InsufficientCreditsMessage` in chat (not toast)
   - Clears input
   - If backend is somehow reached, middleware also checks balance
   - Returns HTTP 402 with JSON error as fallback

3. **Frontend receives 402**
   - `useGenerateStream` parses error body
   - Sends `{ type: 'error', errorType: 'insufficient_credits', balance: 0.15, required: 0.40 }`

4. **ProjectDetails handles error**
   - Removes loading placeholder
   - Adds `InsufficientCreditsMessage` to chat
   - Shows: "💰 Insufficient Balance - Current Balance: $0.15..."

5. **User clicks "Add Credits"**
   - Triggers Stripe checkout flow
   - Redirected to Stripe payment page
   - After successful payment, redirected back to app
   - Warning auto-hides when balance sufficient

---

## **Edge Cases Handled**

### **Case 1: Pro Users**
- `useUserBalance` detects `tier === 'pro'`
- Returns `sufficient: true` regardless of balance
- Warning never shows

### **Case 2: Balance Runs Out Mid-Generation**
- Generation starts successfully
- Post-generation billing fails
- Error sent via SSE stream
- Same credit message shown
- User prompted to add credits to save generation

### **Case 3: User Dismisses Warning**
- `showLowBalanceWarning` set to false
- Warning hidden
- On next credit error, flag reset to true
- Warning reappears

### **Case 4: Network Error Loading Balance**
- `useUserBalance` catches error
- Sets `isLoading: false, error: 'Failed to load balance'`
- Warning doesn't show (graceful degradation)
- Backend middleware will still catch insufficient credits

---

## **Testing Checklist**

- [ ] User with $0.05 balance sees warning on project load
- [ ] Warning shows correct shortfall ($0.35)
- [ ] Warning dismissible via X button
- [ ] **User CAN type messages even with low balance**
- [ ] **Clicking Generate shows InsufficientCreditsMessage in chat**
- [ ] **Free tier: "Add Credits" routes to subscription checkout**
- [ ] **Builder tier: "Add Credits" routes to credit top-up checkout**
- [ ] Credit error message shows correct balance values
- [ ] Error message has working "Add Credits" button that opens Stripe
- [ ] Pro users never see warning
- [ ] After adding credits, warning auto-hides
- [ ] Backend 402 error also handled (fallback)
- [ ] Generic errors still show normal error handling

---

## **Design Decisions**

### **Why Inline Warning vs Modal?**
- Modals are intrusive and block workflow
- Inline warnings are visible but non-blocking
- Users can still generate (and see better error message)

### **Why Chat Message vs Toast for Credit Error?**
- Toasts disappear quickly
- Credit errors need persistent upgrade CTA
- Chat messages persist in history
- More space for helpful information

### **Why Allow Typing But Show Error on Generate?**
- User doesn't realize balance is low until they try to generate
- Showing error in chat is less frustrating than blocking input
- Error message is more visible and informative than disabled state
- Backend still checks as fallback validation

### **Why Show Credit Error in Chat vs Toast?**
- Chat messages persist (toasts disappear)
- More space for detailed balance info and CTAs
- Feels like a helpful assistant message
- Clear upgrade path with prominent "Add Credits" button

---

## **Future Improvements**

### **Short Term**
- [ ] Add balance display in header/navbar
- [ ] Show estimated cost before generation
- [ ] Add "Low balance" badge next to Generate button
- [ ] Auto-refresh balance after billing page visit

### **Long Term**
- [ ] Real-time balance updates via WebSocket
- [ ] Show cost breakdown in generation complete message
- [ ] "Add just enough" button (calculates exact shortfall)
- [ ] Balance history/usage analytics page

---

## **Files Changed**

### **New Files**
- `design-system-pro/components/chat/InsufficientCreditsMessage.tsx`
- `design-system-pro/components/shared/LowBalanceWarning.tsx`
- `design-system-pro/hooks/useUserBalance.ts`

### **Modified Files**
- `design-system-pro/hooks/useGenerateStream.ts` (402 error parsing)
- `design-system-pro/pages/ProjectDetails.tsx` (integration + handleAddCredits function)
- `design-system-pro/components/chat/types.ts` (added credit_error type)
- `design-system-pro/components/chat/InsufficientCreditsMessage.tsx` (updated link to /settings)

### **Backend Files (Reference)**
- `conductor/payment/middleware.ts` (already returns structured error)
- `conductor/payment/usage-billing.ts` (balance check function)

---

## **Summary**

The credit UX improvements create a smooth, non-frustrating experience when users run out of credits:

1. **Proactive** - Warn before they hit the wall
2. **Helpful** - Clear explanations, no scary errors
3. **Actionable** - Always provide upgrade path
4. **Persistent** - Information doesn't disappear
5. **Graceful** - Fallback to backend checks if frontend fails

Users now have a clear, frustration-free path to adding credits instead of hitting a confusing error wall.
