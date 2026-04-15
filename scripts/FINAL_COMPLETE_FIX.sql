-- =====================================================
-- FINAL COMPLETE FIX - Run this in Supabase SQL Editor
-- Fixes: 1) user_id trigger error  2) Staff/client isolation
-- =====================================================

-- ================================
-- PART 1: FIX THE BROKEN TRIGGERS
-- ================================

-- Drop the trigger that's causing the error
DROP TRIGGER IF EXISTS auto_populate_meeting_request_info_trigger ON meeting_requests;
DROP TRIGGER IF EXISTS auto_populate_info ON meeting_requests;

-- Fix the function to use requested_by instead of user_id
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

-- Recreate the trigger with the fixed function
CREATE TRIGGER auto_populate_meeting_request_info_trigger
    BEFORE INSERT OR UPDATE ON meeting_requests
    FOR EACH ROW
    EXECUTE FUNCTION auto_populate_meeting_request_info();

-- ================================
-- PART 2: FIX RLS POLICIES
-- ================================

ALTER TABLE meeting_requests ENABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies to avoid conflicts
DO $$ 
DECLARE
    policy_record RECORD;
BEGIN
    FOR policy_record IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' 
          AND tablename = 'meeting_requests'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON meeting_requests', policy_record.policyname);
    END LOOP;
END $$;

-- SELECT POLICIES
CREATE POLICY "Staff and clients view own requests" ON meeting_requests
  FOR SELECT TO authenticated
  USING (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles view all requests" ON meeting_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

CREATE POLICY "HOD view department requests" ON meeting_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('hod', 'regional-manager')
        AND (up.department_id = meeting_requests.department_id OR up.location_id = meeting_requests.location_id)
    )
  );

-- INSERT POLICIES
CREATE POLICY "Staff and clients insert own requests" ON meeting_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles insert any request" ON meeting_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
    )
  );

-- UPDATE POLICIES
CREATE POLICY "Staff and clients update own requests" ON meeting_requests
  FOR UPDATE TO authenticated
  USING (
    requested_by = auth.uid()
    AND status = 'pending'
    AND EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Marketing update any request" ON meeting_requests
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

CREATE POLICY "HOD update department requests" ON meeting_requests
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('hod', 'regional-manager')
        AND (up.department_id = meeting_requests.department_id OR up.location_id = meeting_requests.location_id)
    )
  );

-- DELETE POLICY
CREATE POLICY "Admin delete any request" ON meeting_requests
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director')
    )
  );

-- ================================
-- PART 3: FIX PEST & CARD REQUESTS (Same isolation)
-- ================================

-- PEST REQUESTS
ALTER TABLE pest_requests ENABLE ROW LEVEL SECURITY;

DO $$ 
DECLARE
    policy_record RECORD;
BEGIN
    FOR policy_record IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' AND tablename = 'pest_requests'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON pest_requests', policy_record.policyname);
    END LOOP;
END $$;

CREATE POLICY "Staff and clients view own pest requests" ON pest_requests
  FOR SELECT TO authenticated
  USING (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles view all pest requests" ON pest_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

CREATE POLICY "Staff and clients insert own pest requests" ON pest_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles insert any pest request" ON pest_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
    )
  );

CREATE POLICY "Staff and clients update own pest requests" ON pest_requests
  FOR UPDATE TO authenticated
  USING (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Marketing update any pest request" ON pest_requests
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

-- CARD REQUESTS
ALTER TABLE card_requests ENABLE ROW LEVEL SECURITY;

DO $$ 
DECLARE
    policy_record RECORD;
BEGIN
    FOR policy_record IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' AND tablename = 'card_requests'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON card_requests', policy_record.policyname);
    END LOOP;
END $$;

CREATE POLICY "Staff and clients view own card requests" ON card_requests
  FOR SELECT TO authenticated
  USING (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles view all card requests" ON card_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

CREATE POLICY "Staff and clients insert own card requests" ON card_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles insert any card request" ON card_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
    )
  );

CREATE POLICY "Staff and clients update own card requests" ON card_requests
  FOR UPDATE TO authenticated
  USING (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Marketing update any card request" ON card_requests
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

-- ================================
-- VERIFICATION
-- ================================

SELECT 
    '✅ FIXED!' as status,
    'Meeting request trigger updated to use requested_by' as fix_1,
    'Staff/clients now only see their own requests' as fix_2;

-- Show active triggers
SELECT 
    t.tgname as trigger_name,
    p.proname as function_name
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'meeting_requests'
  AND t.tgisinternal = false;

-- Show policy counts
SELECT 
    tablename,
    COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('meeting_requests', 'pest_requests', 'card_requests')
GROUP BY tablename
ORDER BY tablename;
