-- ═══════════════════════════════════════════════════════════════════════
-- SOFT DELETE & USER CHURN TRACKING
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

-- ───────────────────────────────────────────────────────────────────────
-- 1. Add soft delete column to profiles
-- ───────────────────────────────────────────────────────────────────────

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN public.profiles.deleted_at IS 'Timestamp when user account was deleted (soft delete)';

-- Index for filtering out deleted users
CREATE INDEX IF NOT EXISTS idx_profiles_deleted_at
ON public.profiles(deleted_at)
WHERE deleted_at IS NOT NULL;

-- ───────────────────────────────────────────────────────────────────────
-- 2. Create user deletions tracking table
-- ───────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_deletions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  email TEXT NOT NULL,
  subscription_tier TEXT NOT NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,

  -- Analytics data
  total_projects INTEGER DEFAULT 0,
  total_generations INTEGER DEFAULT 0,
  total_spent DECIMAL(10, 4) DEFAULT 0,
  account_age_days INTEGER,
  last_active_at TIMESTAMP WITH TIME ZONE,

  -- Deletion metadata
  deletion_reason TEXT,
  deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_by_user BOOLEAN DEFAULT true,

  -- Stripe cleanup status
  stripe_subscription_canceled BOOLEAN DEFAULT false,
  stripe_customer_deleted BOOLEAN DEFAULT false

  -- Note: No foreign key constraint - we want to preserve deletion records
  -- even after the auth user is deleted (for analytics and churn tracking)
);

COMMENT ON TABLE public.user_deletions IS 'Tracks deleted user accounts for analytics and churn analysis';

-- Index for analytics queries
CREATE INDEX IF NOT EXISTS idx_user_deletions_deleted_at
ON public.user_deletions(deleted_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_deletions_email
ON public.user_deletions(email);

-- ───────────────────────────────────────────────────────────────────────
-- 3. Add soft delete to projects
-- ───────────────────────────────────────────────────────────────────────

ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN public.projects.deleted_at IS 'Timestamp when project was deleted (soft delete)';

-- ───────────────────────────────────────────────────────────────────────
-- 4. Create function to check if user was previously deleted
-- ───────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.check_previous_deletion(email_param TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deletion_count INTEGER;
  last_deletion RECORD;
BEGIN
  -- Count how many times this email was deleted
  SELECT COUNT(*) INTO deletion_count
  FROM public.user_deletions
  WHERE email = email_param;

  IF deletion_count = 0 THEN
    RETURN jsonb_build_object(
      'previously_deleted', false,
      'deletion_count', 0
    );
  END IF;

  -- Get details of most recent deletion
  SELECT * INTO last_deletion
  FROM public.user_deletions
  WHERE email = email_param
  ORDER BY deleted_at DESC
  LIMIT 1;

  RETURN jsonb_build_object(
    'previously_deleted', true,
    'deletion_count', deletion_count,
    'last_deleted_at', last_deletion.deleted_at,
    'last_tier', last_deletion.subscription_tier,
    'days_since_deletion', EXTRACT(DAY FROM NOW() - last_deletion.deleted_at)
  );
END;
$$;

COMMENT ON FUNCTION public.check_previous_deletion IS 'Check if an email was previously associated with a deleted account';

-- ───────────────────────────────────────────────────────────────────────
-- 5. Enable RLS on user_deletions table
-- ───────────────────────────────────────────────────────────────────────

ALTER TABLE public.user_deletions ENABLE ROW LEVEL SECURITY;

-- Admin-only access to deletion records
CREATE POLICY "Only service role can access user deletions"
ON public.user_deletions
FOR ALL
USING (false); -- No one can access via RLS (only service role)

COMMIT;

-- ═══════════════════════════════════════════════════════════════════════
-- MIGRATION COMPLETE ✅
-- ═══════════════════════════════════════════════════════════════════════
