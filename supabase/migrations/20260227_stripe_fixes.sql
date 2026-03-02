-- ═══════════════════════════════════════════════════════════════════════
-- STRIPE PAYMENT SYSTEM - DATABASE FIXES & MIGRATIONS
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

-- ───────────────────────────────────────────────────────────────────────
-- 1. Fix Credit Deduction RPC Function
-- ───────────────────────────────────────────────────────────────────────

-- Drop old function if exists
DROP FUNCTION IF EXISTS public.deduct_credit(uuid);

-- Create new deduct_user_credit function (matches middleware call)
CREATE OR REPLACE FUNCTION public.deduct_user_credit(
  user_id_param UUID,
  credit_type_param TEXT DEFAULT 'generation'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_credits INTEGER;
  current_tier TEXT;
BEGIN
  -- Get current credits and tier with row lock
  SELECT credits_remaining, subscription_tier
  INTO current_credits, current_tier
  FROM public.profiles
  WHERE id = user_id_param
  FOR UPDATE;

  -- Pro users have unlimited credits (should not call this function)
  IF current_tier = 'pro' THEN
    RETURN jsonb_build_object(
      'success', true,
      'tier', 'pro',
      'remaining', -1,
      'message', 'Pro tier has unlimited credits'
    );
  END IF;

  -- Check if sufficient credits
  IF current_credits IS NULL OR current_credits <= 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Insufficient credits',
      'remaining', COALESCE(current_credits, 0),
      'message', 'Upgrade to Pro for unlimited generations'
    );
  END IF;

  -- Deduct 1 credit
  UPDATE public.profiles
  SET
    credits_remaining = credits_remaining - 1,
    updated_at = NOW()
  WHERE id = user_id_param;

  -- Log usage
  INSERT INTO public.usage (user_id, action, credits_used, metadata)
  VALUES (
    user_id_param,
    credit_type_param,
    1,
    jsonb_build_object(
      'tier', current_tier,
      'remaining_after', current_credits - 1
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'remaining', current_credits - 1,
    'message', 'Credit deducted successfully'
  );
END;
$$;

COMMENT ON FUNCTION public.deduct_user_credit IS
'Atomically deduct one credit from user for free tier. Returns {success, remaining, error?, message}. Pro users return success with remaining=-1.';

-- ───────────────────────────────────────────────────────────────────────
-- 2. Add Missing Columns to Subscriptions Table
-- ───────────────────────────────────────────────────────────────────────

ALTER TABLE public.subscriptions
ADD COLUMN IF NOT EXISTS stripe_price_id TEXT,
ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS canceled_at TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN public.subscriptions.stripe_price_id IS 'Stripe price ID (price_...)';
COMMENT ON COLUMN public.subscriptions.cancel_at_period_end IS 'Whether subscription will cancel at end of billing period';
COMMENT ON COLUMN public.subscriptions.canceled_at IS 'When the subscription was canceled (if applicable)';

-- ───────────────────────────────────────────────────────────────────────
-- 3. Add Stripe Customer ID Index for Faster Webhook Processing
-- ───────────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_profiles_stripe_customer_id
ON public.profiles(stripe_customer_id)
WHERE stripe_customer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_subscription_id
ON public.subscriptions(stripe_subscription_id)
WHERE stripe_subscription_id IS NOT NULL;

-- ───────────────────────────────────────────────────────────────────────
-- 4. Add Usage Tracking Index
-- ───────────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_usage_user_created
ON public.usage(user_id, created_at DESC);

-- ───────────────────────────────────────────────────────────────────────
-- 5. Create Helper Function: Get User Credit Status
-- ───────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_user_credit_status(user_id_param UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  profile_data RECORD;
  usage_count INTEGER;
BEGIN
  -- Get user profile
  SELECT
    subscription_tier,
    credits_remaining,
    stripe_customer_id
  INTO profile_data
  FROM public.profiles
  WHERE id = user_id_param;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'User not found');
  END IF;

  -- Get usage this month
  SELECT COUNT(*) INTO usage_count
  FROM public.usage
  WHERE user_id = user_id_param
    AND created_at >= DATE_TRUNC('month', NOW());

  RETURN jsonb_build_object(
    'tier', profile_data.subscription_tier,
    'credits_remaining', profile_data.credits_remaining,
    'has_subscription', profile_data.stripe_customer_id IS NOT NULL,
    'usage_this_month', usage_count,
    'can_generate', (
      profile_data.subscription_tier = 'pro' OR
      (profile_data.credits_remaining IS NOT NULL AND profile_data.credits_remaining > 0)
    )
  );
END;
$$;

COMMENT ON FUNCTION public.get_user_credit_status IS
'Get user credit status including tier, remaining credits, and usage stats';

-- ───────────────────────────────────────────────────────────────────────
-- 6. Verify Migration
-- ───────────────────────────────────────────────────────────────────────

-- Test deduct_user_credit function exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc
    WHERE proname = 'deduct_user_credit'
  ) THEN
    RAISE EXCEPTION 'deduct_user_credit function was not created';
  END IF;
END $$;

-- Test get_user_credit_status function exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc
    WHERE proname = 'get_user_credit_status'
  ) THEN
    RAISE EXCEPTION 'get_user_credit_status function was not created';
  END IF;
END $$;

COMMIT;

-- ═══════════════════════════════════════════════════════════════════════
-- MIGRATION COMPLETE ✅
-- ═══════════════════════════════════════════════════════════════════════
