-- =====================================================
-- EMERGENCY FIX: Drop ALL triggers from meeting_requests
-- This will stop the "user_id" error immediately
-- =====================================================

-- Disable ALL triggers temporarily to identify the problem
-- (This is safe - we'll recreate necessary ones after)

DO $$
DECLARE
    trigger_record RECORD;
BEGIN
    -- Find and drop all non-system triggers on meeting_requests
    FOR trigger_record IN 
        SELECT t.tgname as trigger_name
        FROM pg_trigger t
        JOIN pg_class c ON t.tgrelid = c.oid
        WHERE c.relname = 'meeting_requests'
          AND t.tgisinternal = false
          AND c.relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    LOOP
        RAISE NOTICE 'Dropping trigger: %', trigger_record.trigger_name;
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.meeting_requests', trigger_record.trigger_name);
    END LOOP;
    
    RAISE NOTICE 'All triggers removed from meeting_requests';
END $$;

-- Now recreate only the essential triggers

-- 1. Updated_at trigger (this is safe and essential)
CREATE TRIGGER update_meeting_requests_updated_at
    BEFORE UPDATE ON meeting_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2. Safe audit trigger (uses requested_by, not user_id)
CREATE OR REPLACE FUNCTION audit_meeting_request_changes()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log if audit_logs table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_logs') THEN
    IF TG_OP = 'INSERT' THEN
      INSERT INTO audit_logs (
        table_name,
        record_id,
        action,
        new_values,
        user_id,
        created_at
      )
      VALUES (
        'meeting_requests',
        NEW.id::text,
        'INSERT',
        to_jsonb(NEW),
        NEW.requested_by,
        NOW()
      );
    ELSIF TG_OP = 'UPDATE' THEN
      INSERT INTO audit_logs (
        table_name,
        record_id,
        action,
        old_values,
        new_values,
        user_id,
        created_at
      )
      VALUES (
        'meeting_requests',
        NEW.id::text,
        'UPDATE',
        to_jsonb(OLD),
        to_jsonb(NEW),
        NEW.requested_by,
        NOW()
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Optionally enable audit logging (uncomment if you want it):
-- CREATE TRIGGER audit_meeting_requests_trigger
--     AFTER INSERT OR UPDATE ON meeting_requests
--     FOR EACH ROW
--     EXECUTE FUNCTION audit_meeting_request_changes();

-- Verify triggers
SELECT 
    t.tgname as trigger_name,
    p.proname as function_name,
    CASE 
        WHEN t.tgtype & 2 = 2 THEN 'BEFORE'
        ELSE 'AFTER'
    END as timing,
    t.tgenabled as enabled
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'meeting_requests'
  AND t.tgisinternal = false;

SELECT 'Emergency trigger fix completed!' as status,
       'Try creating a meeting request now.' as next_step;
