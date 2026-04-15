-- ============================================
-- FIX AUDIT TRIGGER - Type Casting Issue
-- ============================================
-- The audit trigger is trying to insert text into integer column
-- This fixes the type mismatch for record_id
-- ============================================

-- First, let's see what the current trigger looks like
SELECT 
    tgname as trigger_name,
    pg_get_triggerdef(oid) as trigger_definition
FROM pg_trigger
WHERE tgname LIKE '%audit%'
AND tgrelid = 'pest_requests'::regclass;

-- Option 1: If record_id should be TEXT, change the column type
-- ALTER TABLE audit_logs ALTER COLUMN record_id TYPE TEXT;

-- Option 2: If record_id should be INTEGER, the trigger needs to cast properly
-- This is more likely the fix. Run this to see the audit_logs structure:
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'audit_logs'
ORDER BY ordinal_position;

-- Most likely fix: Drop and recreate the trigger with proper casting
-- But first we need to see the trigger code. Run the first SELECT above,
-- then share the output so we can fix the trigger properly.

SELECT '⚠️ Run the SELECT statements above to diagnose the audit trigger issue' as "Status";
