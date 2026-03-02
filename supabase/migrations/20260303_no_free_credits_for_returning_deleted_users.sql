-- ═══════════════════════════════════════════════════════════════════════
-- PREVENT FREE CREDITS FOR RETURNING DELETED USERS
-- If a user deletes their account and creates a new one, they should NOT
-- get the $2.50 free credits again
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

-- ───────────────────────────────────────────────────────────────────────
-- 1. Remove default credit balance from column definition
-- ───────────────────────────────────────────────────────────────────────

ALTER TABLE public.profiles
ALTER COLUMN credit_balance SET DEFAULT 0.00;

COMMENT ON COLUMN public.profiles.credit_balance IS
'Prepaid dollar balance. New users get $2.50 unless they previously deleted their account. Checked via trigger.';

-- ───────────────────────────────────────────────────────────────────────
-- 2. Create trigger function to set initial credits intelligently
-- ───────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.set_initial_credits()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_email TEXT;
  was_deleted BOOLEAN;
BEGIN
  -- Get email from the new profile record
  user_email := NEW.email;

  -- Check if this email previously deleted their account
  SELECT EXISTS (
    SELECT 1
    FROM public.user_deletions
    WHERE email = user_email
  ) INTO was_deleted;

  -- If user previously deleted account, they get $0
  -- If new user, they get $2.50 free credits
  IF was_deleted THEN
    NEW.credit_balance := 0.00;
    RAISE NOTICE 'User % previously deleted account - no free credits', user_email;
  ELSE
    NEW.credit_balance := 2.50;
    RAISE NOTICE 'New user % - granted $2.50 free credits', user_email;
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.set_initial_credits IS
'Trigger function: Sets credit_balance to $2.50 for new users, $0 for users who previously deleted their account';

-- ───────────────────────────────────────────────────────────────────────
-- 3. Create trigger on profiles table
-- ───────────────────────────────────────────────────────────────────────

DROP TRIGGER IF EXISTS trigger_set_initial_credits ON public.profiles;

CREATE TRIGGER trigger_set_initial_credits
BEFORE INSERT ON public.profiles
FOR EACH ROW
WHEN (NEW.credit_balance IS NULL OR NEW.credit_balance = 0.00)
EXECUTE FUNCTION public.set_initial_credits();

COMMENT ON TRIGGER trigger_set_initial_credits ON public.profiles IS
'Sets initial credit balance based on deletion history - prevents abuse from re-signup';

COMMIT;

-- ═══════════════════════════════════════════════════════════════════════
-- MIGRATION COMPLETE ✅
-- Users who previously deleted their account will get $0 on re-signup
-- ═══════════════════════════════════════════════════════════════════════
