-- =====================================================
-- FIX MEETING REQUEST TRIGGER & RLS POLICIES
-- Run this in Supabase SQL Editor to resolve:
-- 1. "record new has no field user_id" error
-- 2. Staff/client seeing other users' requests
-- =====================================================

-- ================================
-- STEP 1: FIND AND FIX TRIGGERS
-- ================================

-- List all triggers on meeting_requests to identify the problem
DO $$
DECLARE
  trigger_rec RECORD;
BEGIN
  RAISE NOTICE '=== TRIGGERS ON meeting_requests ===';
  FOR trigger_rec IN
    SELECT
      tg.tgname as trigger_name,
      p.proname as function_name
    FROM pg_trigger tg
    JOIN pg_proc p ON p.oid = tg.tgfoid
    WHERE tg.tgrelid = 'public.meeting_requests'::regclass
      AND NOT tg.tgisinternal
  LOOP
    RAISE NOTICE 'Trigger: %, Function: %', trigger_rec.trigger_name, trigger_rec.function_name;
  END LOOP;
END $$;

-- Drop any existing audit triggers that might reference user_id
DROP TRIGGER IF EXISTS audit_meeting_requests_trigger ON meeting_requests;
DROP TRIGGER IF EXISTS log_meeting_requests_changes ON meeting_requests;
DROP TRIGGER IF EXISTS meeting_requests_audit_trigger ON meeting_requests;

-- Create/replace a safe audit function that uses requested_by instead of user_id
CREATE OR REPLACE FUNCTION audit_meeting_request_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (
      table_name,
      record_id,
      action,
      new_values,
      user_id,
      user_name,
      created_at
    )
    VALUES (
      'meeting_requests',
      NEW.id::text,
      'INSERT',
      to_jsonb(NEW),
      NEW.requested_by,
      COALESCE(
        (SELECT up.full_name FROM user_profiles up WHERE up.id = NEW.requested_by LIMIT 1),
        (SELECT au.email FROM auth.users au WHERE au.id = NEW.requested_by LIMIT 1)
      ),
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
      user_name,
      created_at
    )
    VALUES (
      'meeting_requests',
      NEW.id::text,
      'UPDATE',
      to_jsonb(OLD),
      to_jsonb(NEW),
      NEW.requested_by,
      COALESCE(
        (SELECT up.full_name FROM user_profiles up WHERE up.id = NEW.requested_by LIMIT 1),
        (SELECT au.email FROM auth.users au WHERE au.id = NEW.requested_by LIMIT 1)
      ),
      NOW()
    );
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO audit_logs (
      table_name,
      record_id,
      action,
      old_values,
      user_id,
      user_name,
      created_at
    )
    VALUES (
      'meeting_requests',
      OLD.id::text,
      'DELETE',
      to_jsonb(OLD),
      OLD.requested_by,
      COALESCE(
        (SELECT up.full_name FROM user_profiles up WHERE up.id = OLD.requested_by LIMIT 1),
        (SELECT au.email FROM auth.users au WHERE au.id = OLD.requested_by LIMIT 1)
      ),
      NOW()
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate audit trigger (optional - only if you want audit logging)
-- Uncomment if needed:
-- CREATE TRIGGER audit_meeting_requests_trigger
--   AFTER INSERT OR UPDATE OR DELETE ON meeting_requests
--   FOR EACH ROW EXECUTE FUNCTION audit_meeting_request_changes();

-- ================================
-- STEP 2: FIX RLS POLICIES FOR MEETING REQUESTS
-- Staff and clients should only see their own requests
-- ================================

-- Enable RLS if not already enabled
ALTER TABLE meeting_requests ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DROP POLICY IF EXISTS "Users can view own meeting requests" ON meeting_requests;
DROP POLICY IF EXISTS "Staff can view own meeting requests" ON meeting_requests;
DROP POLICY IF EXISTS "Clients can view own meeting requests" ON meeting_requests;
DROP POLICY IF EXISTS "Marketing can view all meeting requests" ON meeting_requests;
DROP POLICY IF EXISTS "HOD can view department meeting requests" ON meeting_requests;
DROP POLICY IF EXISTS "Users can insert own meeting requests" ON meeting_requests;
DROP POLICY IF EXISTS "Staff can insert meeting requests" ON meeting_requests;
DROP POLICY IF EXISTS "Users can update own meeting requests" ON meeting_requests;
DROP POLICY IF EXISTS "Marketing can update meeting requests" ON meeting_requests;

-- ================================
-- SELECT POLICIES
-- ================================

-- Staff and clients can only see their own requests
CREATE POLICY "Staff and clients view own requests" ON meeting_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('staff', 'client')
        AND meeting_requests.requested_by = auth.uid()
    )
  );

-- Marketing, admin, director can view all requests
CREATE POLICY "Privileged roles view all requests" ON meeting_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

-- HODs can view requests from their department/location
CREATE POLICY "HOD view department requests" ON meeting_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('hod', 'regional-manager')
        AND (
          up.department_id = meeting_requests.department_id
          OR up.location_id = meeting_requests.location_id
        )
    )
  );

-- ================================
-- INSERT POLICIES
-- ================================

-- Staff and clients can create their own requests
CREATE POLICY "Staff and clients insert own requests" ON meeting_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('staff', 'client')
    )
  );

-- Marketing and admin can create requests on behalf of others
CREATE POLICY "Privileged roles insert any request" ON meeting_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
    )
  );

-- ================================
-- UPDATE POLICIES
-- ================================

-- Staff and clients can only update their own pending requests
CREATE POLICY "Staff and clients update own requests" ON meeting_requests
  FOR UPDATE
  TO authenticated
  USING (
    requested_by = auth.uid()
    AND status = 'pending'
    AND EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('staff', 'client')
    )
  );

-- Marketing can update any request
CREATE POLICY "Marketing update any request" ON meeting_requests
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

-- HOD can update requests from their department (approval fields)
CREATE POLICY "HOD update department requests" ON meeting_requests
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('hod', 'regional-manager')
        AND (
          up.department_id = meeting_requests.department_id
          OR up.location_id = meeting_requests.location_id
        )
    )
  );

-- ================================
-- DELETE POLICIES (Optional - usually restricted)
-- ================================

-- Only admins can delete
CREATE POLICY "Admin delete any request" ON meeting_requests
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director')
    )
  );

-- ================================
-- VERIFICATION
-- ================================

-- List all policies on meeting_requests
DO $$
DECLARE
  policy_rec RECORD;
BEGIN
  RAISE NOTICE '=== RLS POLICIES ON meeting_requests ===';
  FOR policy_rec IN
    SELECT
      schemaname,
      tablename,
      policyname,
      permissive,
      roles,
      cmd
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'meeting_requests'
    ORDER BY cmd, policyname
  LOOP
    RAISE NOTICE 'Policy: % (%), Cmd: %, Roles: %',
      policy_rec.policyname,
      CASE WHEN policy_rec.permissive = 'PERMISSIVE' THEN 'PERMISSIVE' ELSE 'RESTRICTIVE' END,
      policy_rec.cmd,
      policy_rec.roles;
  END LOOP;
END $$;

-- Success message
SELECT 'Meeting request trigger and RLS policies fixed successfully!' as status,
       'Staff and clients now only see their own requests.' as note;
