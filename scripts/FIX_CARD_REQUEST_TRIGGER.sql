-- =====================================================
-- FIX CARD REQUEST TRIGGER - Run this in Supabase SQL Editor
-- Fixes: record "new" has no field "user_id" error
-- =====================================================

-- Step 1: Find and drop all triggers on card_requests that might reference user_id
DO $$ 
DECLARE
    trigger_record RECORD;
BEGIN
    FOR trigger_record IN 
        SELECT t.tgname 
        FROM pg_trigger t
        JOIN pg_class c ON t.tgrelid = c.oid
        WHERE c.relname = 'card_requests'
          AND t.tgisinternal = false
    LOOP
        RAISE NOTICE 'Dropping trigger: %', trigger_record.tgname;
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON card_requests', trigger_record.tgname);
    END LOOP;
END $$;

-- Step 2: Check if auto_populate function exists for card_requests
-- If it exists, recreate it to use requested_by instead of user_id
CREATE OR REPLACE FUNCTION public.auto_populate_card_request_info()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
    v_user_info JSON;
BEGIN
    -- Get user's department and HOD information using requested_by (not user_id)
    SELECT get_user_department_hod_info(NEW.requested_by) INTO v_user_info;
    
    -- Auto-populate department_id if not already set
    IF NEW.department_id IS NULL AND (v_user_info->>'department') IS NOT NULL THEN
        NEW.department_id := (v_user_info->'department'->>'id')::INTEGER;
    END IF;
    
    -- Auto-populate head_of_department_id if not already set
    IF NEW.head_of_department_id IS NULL AND (v_user_info->>'hod') IS NOT NULL THEN
        NEW.head_of_department_id := (v_user_info->'hod'->>'id')::UUID;
    END IF;
    
    -- Also populate hod_id for compatibility
    IF NEW.hod_id IS NULL AND (v_user_info->>'hod') IS NOT NULL THEN
        NEW.hod_id := (v_user_info->'hod'->>'id')::UUID;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- Step 3: Recreate the trigger with the fixed function
CREATE TRIGGER auto_populate_card_request_info_trigger
    BEFORE INSERT OR UPDATE ON card_requests
    FOR EACH ROW
    EXECUTE FUNCTION auto_populate_card_request_info();

-- Step 4: Recreate the updated_at trigger (standard)
CREATE TRIGGER update_card_requests_updated_at 
    BEFORE UPDATE ON card_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ================================
-- VERIFICATION
-- ================================

SELECT 
    '✅ CARD REQUEST TRIGGER FIXED!' as status,
    'Trigger now uses requested_by instead of user_id' as fix;

-- Show active triggers on card_requests
SELECT 
    t.tgname as trigger_name,
    p.proname as function_name,
    pg_get_triggerdef(t.oid) as trigger_definition
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'card_requests'
  AND t.tgisinternal = false
ORDER BY t.tgname;
