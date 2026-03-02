# Frontend Balance Display Integration Guide

Complete guide for integrating usage-based billing UI into the frontend.

---

## 📡 API Endpoint

### `GET /api/payment/credit-status`

**Authentication**: Required (Bearer token)

**Response**:
```json
{
  "tier": "builder" | "pro" | "free",
  "balance": 8.45,
  "has_subscription": true,
  "usage_this_month": 12,
  "spent_this_month": 3.55,
  "can_generate": true
}
```

**Field Descriptions**:
- `tier`: User's subscription tier
  - `"free"`: Free tier with $1.00 starting balance
  - `"builder"`: Paid tier with $12.00 monthly allowance
  - `"pro"`: Unlimited tier (no balance tracking)
- `balance`: Current dollar balance (prepaid wallet)
- `has_subscription`: Whether user has active Stripe subscription
- `usage_this_month`: Number of generations this month
- `spent_this_month`: Total dollars spent this month
- `can_generate`: Whether user can generate (balance >= $0.40 OR tier === "pro")

---

## 🎨 UI Components

### 1. Balance Display Component

**For Builder Tier** (shows progress bar):

```tsx
interface CreditStatusProps {
  status: {
    tier: string;
    balance: number;
    spent_this_month: number;
  };
}

function CreditBalance({ status }: CreditStatusProps) {
  if (status.tier === 'pro') {
    return (
      <div className="credit-balance unlimited">
        <span className="badge">✨ Unlimited</span>
        <span className="tier-name">Pro Plan</span>
      </div>
    );
  }

  const monthlyAllowance = 12.00;
  const percentRemaining = (status.balance / monthlyAllowance) * 100;
  const isLow = status.balance < 2.00;

  return (
    <div className={`credit-balance ${isLow ? 'low' : ''}`}>
      {/* Progress Bar */}
      <div className="progress-container">
        <div
          className="progress-bar"
          style={{ width: `${Math.max(0, Math.min(100, percentRemaining))}%` }}
        />
      </div>

      {/* Balance Text */}
      <div className="balance-info">
        <span className="amount">${status.balance.toFixed(2)}</span>
        <span className="label">remaining</span>
      </div>

      {/* Monthly Stats */}
      <div className="monthly-stats">
        <span className="spent">
          ${status.spent_this_month.toFixed(2)} used this month
        </span>
      </div>

      {/* Low Balance Warning */}
      {isLow && (
        <div className="warning">
          ⚠️ Low balance - Add credits to continue building
        </div>
      )}
    </div>
  );
}
```

---

### 2. Header Balance Widget

**Compact display for navbar/header**:

```tsx
function HeaderBalance() {
  const [status, setStatus] = useState<any>(null);

  useEffect(() => {
    fetchCreditStatus();
  }, []);

  const fetchCreditStatus = async () => {
    const res = await fetch('/api/payment/credit-status', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    setStatus(data);
  };

  if (!status) return <div>Loading...</div>;

  return (
    <div className="header-balance">
      {status.tier === 'pro' ? (
        <span className="unlimited-badge">✨ Pro</span>
      ) : (
        <span className={`balance ${status.balance < 2 ? 'low' : ''}`}>
          ${status.balance.toFixed(2)}
        </span>
      )}
    </div>
  );
}
```

---

### 3. Update Balance After Generation

**Listen for completion event and refresh balance**:

```tsx
function useGenerationWithBilling() {
  const [balance, setBalance] = useState<number | null>(null);

  const generate = async (params: GenerateParams) => {
    const eventSource = new EventSource('/api/generate/stream');

    eventSource.addEventListener('complete', (event) => {
      const data = JSON.parse(event.data);

      // Update balance from billing info
      if (data.billing) {
        setBalance(data.billing.balance);

        // Show toast notification
        if (!data.billing.unlimited) {
          toast.info(
            `Used $${data.billing.charged.toFixed(2)} | ` +
            `$${data.billing.balance.toFixed(2)} remaining`
          );
        }
      }
    });

    return eventSource;
  };

  return { generate, balance };
}
```

---

### 4. Insufficient Balance Error Handling

**Handle 402 Payment Required responses**:

```tsx
async function handleGeneration(prompt: string) {
  try {
    const response = await fetch('/api/generate/stream', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ prompt })
    });

    if (response.status === 402) {
      const error = await response.json();

      // Show upgrade modal
      showUpgradeModal({
        title: 'Insufficient Balance',
        message: error.message,
        currentBalance: error.balance,
        requiredBalance: error.required
      });

      return;
    }

    // Continue with generation...
  } catch (err) {
    console.error('Generation error:', err);
  }
}
```

---

## 🎨 Example Styles (Tailwind CSS)

```tsx
// Balance Progress Bar
<div className="w-full bg-gray-200 rounded-full h-2 mb-2">
  <div
    className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
    style={{ width: `${percentRemaining}%` }}
  />
</div>

// Balance Amount
<div className="text-2xl font-bold">
  ${balance.toFixed(2)}
</div>

// Low Balance Warning
{balance < 2.00 && (
  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-2">
    <div className="flex items-center gap-2 text-amber-800">
      <AlertCircle size={16} />
      <span className="text-sm">Low balance - Add credits to continue</span>
    </div>
  </div>
)}

// Unlimited Badge
<div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-full">
  <Sparkles size={16} />
  <span className="font-semibold">Unlimited</span>
</div>
```

---

## 📊 Real-time Balance Updates

### Option 1: Polling (Simple)

```tsx
useEffect(() => {
  const interval = setInterval(async () => {
    const res = await fetch('/api/payment/credit-status');
    const data = await res.json();
    setBalance(data.balance);
  }, 30000); // Refresh every 30 seconds

  return () => clearInterval(interval);
}, []);
```

### Option 2: Update from SSE Events (Recommended)

```tsx
// Already integrated - the complete event includes billing info
eventSource.addEventListener('complete', (event) => {
  const { billing } = JSON.parse(event.data);
  if (billing) {
    setBalance(billing.balance);
  }
});
```

---

## 🚨 Edge Cases to Handle

### 1. Balance Depletes During Generation
- Backend checks balance BEFORE generation starts
- If insufficient, returns 402 with current balance
- Frontend should show upgrade modal

### 2. Pro Users
- Don't show balance progress bar
- Show "Unlimited" badge instead
- Skip all balance checks

### 3. Free Tier Users
- Show $X.XX remaining (starts at $1.00)
- Encourage upgrade when balance < $2.00
- Clear messaging about pay-as-you-go vs subscription

### 4. Subscription Renewal
- Balance automatically refills to $12.00 on renewal
- Frontend polling will pick up new balance
- Consider showing celebratory animation on refill

---

## 🧪 Testing Checklist

- [ ] Balance displays correctly for free users
- [ ] Balance displays correctly for builder users
- [ ] Pro users see "Unlimited" badge
- [ ] Progress bar updates after each generation
- [ ] Low balance warning appears at < $2.00
- [ ] Insufficient balance error shows upgrade modal
- [ ] Balance refreshes on page reload
- [ ] Monthly stats display correctly
- [ ] Toast notifications work for billing updates

---

## 📱 Responsive Design Recommendations

**Desktop (Dashboard)**:
```
┌─────────────────────────────────────┐
│  💰 Credit Balance                  │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│  $8.45 remaining                    │
│  $3.55 used this month              │
└─────────────────────────────────────┘
```

**Mobile (Header)**:
```
┌──────────┐
│ $8.45    │
└──────────┘
```

**Pro Badge (All Sizes)**:
```
┌──────────────┐
│ ✨ Unlimited │
└──────────────┘
```

---

## 🔗 Related Files

- Backend: `conductor/payment/routes.ts` (credit-status endpoint)
- Billing: `conductor/payment/usage-billing.ts` (deduction logic)
- Stream: `conductor/stream-endpoint.ts` (returns billing in complete event)
- Database: `supabase/migrations/20260227_usage_billing.sql` (RPC function)
