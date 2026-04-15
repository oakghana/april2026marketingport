-- =====================================================
-- FIX ALL REQUEST TRIGGERS - Run this in Supabase SQL Editor
-- Fixes: record "new" has no field "user_id" error
-- Applies to: meeting_requests, card_requests, pest_requests
-- =====================================================

-- ================================
-- PART 1: FIX MEETING REQUESTS
-- ================================

DROP TRIGGER IF EXISTS auto_populate_meeting_request_info_trigger ON meeting_requests;
DROP TRIGGER IF EXISTS auto_populate_info ON meeting_requests;

CREATE OR REPLACE FUNCTION public.auto_populate_meeting_request_info()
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

CREATE TRIGGER auto_populate_meeting_request_info_trigger
    BEFORE INSERT OR UPDATE ON meeting_requests
    FOR EACH ROW
    EXECUTE FUNCTION auto_populate_meeting_request_info();

-- ================================
-- PART 2: FIX CARD REQUESTS
-- ================================

-- Drop any existing triggers on card_requests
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
          AND t.tgname LIKE '%auto_populate%'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON card_requests', trigger_record.tgname);
    END LOOP;
END $$;

-- Create fixed auto-populate function for card requests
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

-- Recreate the trigger
CREATE TRIGGER auto_populate_card_request_info_trigger
    BEFORE INSERT OR UPDATE ON card_requests
    FOR EACH ROW
    EXECUTE FUNCTION auto_populate_card_request_info();

-- Recreate updated_at trigger if it doesn't exist
DROP TRIGGER IF EXISTS update_card_requests_updated_at ON card_requests;
CREATE TRIGGER update_card_requests_updated_at 
    BEFORE UPDATE ON card_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ================================
-- PART 3: FIX PEST REQUESTS
-- ================================

-- Drop any existing triggers on pest_requests
DO $$ 
DECLARE
    trigger_record RECORD;
BEGIN
    FOR trigger_record IN 
        SELECT t.tgname 
        FROM pg_trigger t
        JOIN pg_class c ON t.tgrelid = c.oid
        WHERE c.relname = 'pest_requests'
          AND t.tgisinternal = false
          AND t.tgname LIKE '%auto_populate%'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON pest_requests', trigger_record.tgname);
    END LOOP;
END $$;

-- Create fixed auto-populate function for pest requests
CREATE OR REPLACE FUNCTION public.auto_populate_pest_request_info()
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

-- Recreate the trigger
CREATE TRIGGER auto_populate_pest_request_info_trigger
    BEFORE INSERT OR UPDATE ON pest_requests
    FOR EACH ROW
    EXECUTE FUNCTION auto_populate_pest_request_info();

-- Recreate updated_at trigger if it doesn't exist
DROP TRIGGER IF EXISTS update_pest_requests_updated_at ON pest_requests;
CREATE TRIGGER update_pest_requests_updated_at 
    BEFORE UPDATE ON pest_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ================================
-- VERIFICATION
-- ================================

SELECT 
    '✅ ALL REQUEST TRIGGERS FIXED!' as status,
    'All triggers now use requested_by instead of user_id' as fix;

-- Show active triggers on all request tables
SELECT 
    c.relname as table_name,
    t.tgname as trigger_name,
    p.proname as function_name
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname IN ('meeting_requests', 'card_requests', 'pest_requests')
  AND t.tgisinternal = false
ORDER BY c.relname, t.tgname;
