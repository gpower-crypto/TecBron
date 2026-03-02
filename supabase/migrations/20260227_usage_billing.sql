-- ═══════════════════════════════════════════════════════════════════════
-- USAGE-BASED BILLING SYSTEM - DATABASE MIGRATION
-- ═══════════════════════════════════════════════════════════════════════
-- Implements prepaid wallet with usage-based deduction (Anthropic/Cursor model)
-- Credits = Dollars (1:1)
-- Subscription = Prepaid monthly wallet
-- Internal metering with 1.7x markup, $0.40 min, $5.00 max per generation

BEGIN;

-- ───────────────────────────────────────────────────────────────────────
-- 1. Migrate from Integer Credits → Dollar Balance
-- ───────────────────────────────────────────────────────────────────────

ALTER TABLE public.profiles
DROP COLUMN IF EXISTS credits_remaining CASCADE,
ADD COLUMN IF NOT EXISTS credit_balance DECIMAL(10,2) DEFAULT 2.50;

COMMENT ON COLUMN public.profiles.credit_balance IS
'Prepaid dollar balance. $1.00 = 1 dollar. Deducted based on actual usage with 1.7x markup.';

-- Set default $2.50 for existing free users (2-3 generations)
UPDATE public.profiles
SET credit_balance = 2.50
WHERE credit_balance IS NULL AND subscription_tier = 'free';

-- Set $12.00 for existing pro users (monthly allowance)
UPDATE public.profiles
SET credit_balance = 12.00
WHERE subscription_tier = 'pro';

-- ───────────────────────────────────────────────────────────────────────
-- 2. Enhance Usage Table for Cost Tracking
-- ───────────────────────────────────────────────────────────────────────

ALTER TABLE public.usage
ADD COLUMN IF NOT EXISTS generation_type TEXT CHECK(generation_type IN ('quick', 'figma')),
ADD COLUMN IF NOT EXISTS frames_processed INTEGER,
ADD COLUMN IF NOT EXISTS api_cost_usd DECIMAL(10,4),      -- Real API cost (e.g., $0.7234)
ADD COLUMN IF NOT EXISTS charged_amount_usd DECIMAL(10,4), -- Amount deducted from balance
ADD COLUMN IF NOT EXISTS markup_multiplier DECIMAL(4,2) DEFAULT 1.70,
ADD COLUMN IF NOT EXISTS cost_breakdown JSONB;             -- Detailed token usage per turn

COMMENT ON COLUMN public.usage.api_cost_usd IS 'Actual LLM API cost without markup';
COMMENT ON COLUMN public.usage.charged_amount_usd IS 'Amount deducted from user balance (includes markup)';
COMMENT ON COLUMN public.usage.cost_breakdown IS 'JSON: {turns: [{model, inputTokens, outputTokens, cachedTokens, cost}], totalTokens, totalCached}';

-- ───────────────────────────────────────────────────────────────────────
-- 3. RPC Function: Deduct Usage Cost from Balance
-- ───────────────────────────────────────────────────────────────────────

DROP FUNCTION IF EXISTS public.deduct_usage_cost(UUID, DECIMAL);

CREATE OR REPLACE FUNCTION public.deduct_usage_cost(
  user_id_param UUID,
  amount_param DECIMAL(10,4)
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_balance DECIMAL(10,2);
  current_tier TEXT;
BEGIN
  -- Get current balance with row lock
  SELECT credit_balance, subscription_tier
  INTO current_balance, current_tier
  FROM public.profiles
  WHERE id = user_id_param
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User not found'
    );
  END IF;

  -- Pro users have unlimited usage (skip deduction, but log usage)
  IF current_tier = 'pro' THEN
    RETURN jsonb_build_object(
      'success', true,
      'tier', 'pro',
      'remaining_balance', -1,
      'unlimited', true,
      'message', 'Pro tier has unlimited usage'
    );
  END IF;

  -- Check if sufficient balance
  IF current_balance IS NULL OR current_balance < amount_param THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Insufficient balance',
      'remaining_balance', COALESCE(current_balance, 0),
      'required', amount_param,
      'message', 'Add credits to continue building'
    );
  END IF;

  -- Deduct amount from balance
  UPDATE public.profiles
  SET
    credit_balance = credit_balance - amount_param,
    updated_at = NOW()
  WHERE id = user_id_param;

  RETURN jsonb_build_object(
    'success', true,
    'remaining_balance', current_balance - amount_param,
    'deducted', amount_param
  );
END;
$$;

COMMENT ON FUNCTION public.deduct_usage_cost IS
'Atomically deduct usage cost from user balance. Returns {success, remaining_balance, deducted}. Pro users return success without deduction.';

-- ───────────────────────────────────────────────────────────────────────
-- 4. Helper Function: Get User Credit Status
-- ───────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_user_credit_status(user_id_param UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  profile_data RECORD;
  usage_count INTEGER;
  total_spent DECIMAL(10,2);
BEGIN
  -- Get user profile
  SELECT
    subscription_tier,
    credit_balance,
    stripe_customer_id
  INTO profile_data
  FROM public.profiles
  WHERE id = user_id_param;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'User not found');
  END IF;

  -- Get usage this month
  SELECT
    COUNT(*),
    COALESCE(SUM(charged_amount_usd), 0)
  INTO usage_count, total_spent
  FROM public.usage
  WHERE user_id = user_id_param
    AND created_at >= DATE_TRUNC('month', NOW());

  RETURN jsonb_build_object(
    'tier', profile_data.subscription_tier,
    'balance', profile_data.credit_balance,
    'has_subscription', profile_data.stripe_customer_id IS NOT NULL,
    'usage_this_month', usage_count,
    'spent_this_month', total_spent,
    'can_generate', (
      profile_data.subscription_tier = 'pro' OR
      (profile_data.credit_balance IS NOT NULL AND profile_data.credit_balance >= 0.40)
    )
  );
END;
$$;

COMMENT ON FUNCTION public.get_user_credit_status IS
'Get user credit status including tier, balance, and monthly usage stats';

-- ───────────────────────────────────────────────────────────────────────
-- 5. Indexes for Performance
-- ───────────────────────────────────────────────────────────────────────

-- Index for user-specific queries with date filtering
CREATE INDEX IF NOT EXISTS idx_usage_user_created
ON public.usage(user_id, created_at DESC);

-- Index for generation type analytics
CREATE INDEX IF NOT EXISTS idx_usage_generation_type
ON public.usage(generation_type, created_at DESC);

-- ───────────────────────────────────────────────────────────────────────
-- 6. Verify Migration
-- ───────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  -- Verify credit_balance column exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'credit_balance'
  ) THEN
    RAISE EXCEPTION 'credit_balance column was not created';
  END IF;

  -- Verify deduct_usage_cost function exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc
    WHERE proname = 'deduct_usage_cost'
  ) THEN
    RAISE EXCEPTION 'deduct_usage_cost function was not created';
  END IF;

  RAISE NOTICE '✅ Usage-based billing migration completed successfully';
END $$;

COMMIT;

-- ═══════════════════════════════════════════════════════════════════════
-- MIGRATION COMPLETE ✅
-- ═══════════════════════════════════════════════════════════════════════
-- Next steps:
-- 1. Run: psql $DATABASE_URL -f supabase/migrations/20260227_usage_billing.sql
-- 2. Implement cost tracking in engine/agent.ts
-- 3. Integrate deduction in conductor/stream-endpoint.ts
