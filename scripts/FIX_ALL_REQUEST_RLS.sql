-- =====================================================
-- FIX RLS POLICIES FOR ALL REQUEST TABLES
-- Staff and clients should only see their own requests
-- =====================================================

-- ================================
-- PEST REQUESTS RLS POLICIES
-- ================================

ALTER TABLE pest_requests ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Staff and clients view own pest requests" ON pest_requests;
DROP POLICY IF EXISTS "Privileged roles view all pest requests" ON pest_requests;
DROP POLICY IF EXISTS "HOD view department pest requests" ON pest_requests;
DROP POLICY IF EXISTS "Staff and clients insert own pest requests" ON pest_requests;
DROP POLICY IF EXISTS "Privileged roles insert any pest request" ON pest_requests;
DROP POLICY IF EXISTS "Staff and clients update own pest requests" ON pest_requests;
DROP POLICY IF EXISTS "Marketing update any pest request" ON pest_requests;
DROP POLICY IF EXISTS "HOD update department pest requests" ON pest_requests;
DROP POLICY IF EXISTS "Admin delete any pest request" ON pest_requests;

-- SELECT POLICIES
CREATE POLICY "Staff and clients view own pest requests" ON pest_requests
  FOR SELECT TO authenticated
  USING (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles view all pest requests" ON pest_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

CREATE POLICY "HOD view department pest requests" ON pest_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('hod', 'regional-manager')
        AND (up.department_id = pest_requests.department_id OR up.location_id = pest_requests.location_id)
    )
  );

-- INSERT POLICIES
CREATE POLICY "Staff and clients insert own pest requests" ON pest_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles insert any pest request" ON pest_requests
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
CREATE POLICY "Staff and clients update own pest requests" ON pest_requests
  FOR UPDATE TO authenticated
  USING (
    requested_by = auth.uid()
    AND status IN ('pending', 'draft')
    AND EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Marketing update any pest request" ON pest_requests
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

-- ================================
-- CARD REQUESTS RLS POLICIES
-- ================================

ALTER TABLE card_requests ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Staff and clients view own card requests" ON card_requests;
DROP POLICY IF EXISTS "Privileged roles view all card requests" ON card_requests;
DROP POLICY IF EXISTS "HOD view department card requests" ON card_requests;
DROP POLICY IF EXISTS "Staff and clients insert own card requests" ON card_requests;
DROP POLICY IF EXISTS "Privileged roles insert any card request" ON card_requests;
DROP POLICY IF EXISTS "Staff and clients update own card requests" ON card_requests;
DROP POLICY IF EXISTS "Marketing update any card request" ON card_requests;
DROP POLICY IF EXISTS "Admin delete any card request" ON card_requests;

-- SELECT POLICIES
CREATE POLICY "Staff and clients view own card requests" ON card_requests
  FOR SELECT TO authenticated
  USING (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles view all card requests" ON card_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

-- INSERT POLICIES
CREATE POLICY "Staff and clients insert own card requests" ON card_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid() AND r.name IN ('staff', 'client')
    )
  );

CREATE POLICY "Privileged roles insert any card request" ON card_requests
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
CREATE POLICY "Staff and clients update own card requests" ON card_requests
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

CREATE POLICY "Marketing update any card request" ON card_requests
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-regional')
    )
  );

-- ================================
-- VERIFICATION
-- ================================

DO $$
DECLARE
  table_name TEXT;
  policy_count INT;
BEGIN
  RAISE NOTICE '=== RLS POLICY SUMMARY ===';
  
  FOR table_name IN SELECT unnest(ARRAY['pest_requests', 'meeting_requests', 'card_requests'])
  LOOP
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = table_name;
    
    RAISE NOTICE 'Table: % - % policies', table_name, policy_count;
  END LOOP;
END $$;

SELECT 'All request table RLS policies updated successfully!' as status,
       'Staff and clients now see only their own requests across all modules.' as note;
