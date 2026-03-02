-- ═══════════════════════════════════════════════════════════════════════
-- FIX USER DELETIONS FOREIGN KEY
-- Remove CASCADE to preserve deletion records after auth user is deleted
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

-- Drop the existing foreign key constraint
ALTER TABLE public.user_deletions
DROP CONSTRAINT IF EXISTS fk_user_deletions_user_id;

-- Don't add it back - we want to keep deletion records even after user is deleted
-- The user_id field becomes a reference to a deleted user, which is fine for analytics

COMMENT ON COLUMN public.user_deletions.user_id IS 'User ID (may reference deleted user for analytics)';

COMMIT;

-- ═══════════════════════════════════════════════════════════════════════
-- MIGRATION COMPLETE ✅
-- Deletion records will now persist after user account is deleted
-- ═══════════════════════════════════════════════════════════════════════
