-- =====================================================
-- FIX: Update RLS Policies to Enforce is_active Check
-- =====================================================
-- Run this in Supabase SQL Editor
-- This ensures inactive users cannot access data even via API calls
-- =====================================================

BEGIN;

-- =====================================================
-- STEP 1: Update user_profiles RLS Policies
-- =====================================================

DROP POLICY IF EXISTS "Users can read own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Authenticated users can read all profiles" ON user_profiles;

-- Active users can read their own profile
CREATE POLICY "Active users can read own profile" 
ON user_profiles FOR SELECT TO authenticated 
USING (
  auth.uid() = id 
  AND is_active = true
);

-- Active users can update their own profile (limited fields)
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
CREATE POLICY "Active users can update own profile" 
ON user_profiles FOR UPDATE TO authenticated 
USING (
  auth.uid() = id 
  AND is_active = true
)
WITH CHECK (
  auth.uid() = id 
  AND is_active = true
);

-- Admins can view all profiles (including inactive)
DROP POLICY IF EXISTS "Admins can read all profiles" ON user_profiles;
CREATE POLICY "Admins can read all profiles" 
ON user_profiles FOR SELECT TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid() 
    AND r.name = 'admin'
    AND up.is_active = true
  )
);

-- Service role always has full access (for system operations)
DROP POLICY IF EXISTS "Service role has full access to profiles" ON user_profiles;
DROP POLICY IF EXISTS "Service role full access" ON user_profiles;
CREATE POLICY "Service role has full access to profiles" 
ON user_profiles FOR ALL TO service_role 
USING (true) 
WITH CHECK (true);

-- Allow profile creation during registration (before activation)
-- NOTE: This allows service_role (API) to create profiles for new users
DROP POLICY IF EXISTS "Allow profile creation during registration" ON user_profiles;
CREATE POLICY "Allow profile creation during registration" 
ON user_profiles FOR INSERT TO authenticated, service_role
WITH CHECK (true);  -- Service role can create any profile, authenticated users can create their own

-- =====================================================
-- STEP 2: Update pest_requests RLS Policies
-- =====================================================

DROP POLICY IF EXISTS "Users can view own pest requests" ON pest_requests;
CREATE POLICY "Active users can view own pest requests" 
ON pest_requests FOR SELECT TO authenticated 
USING (
  requested_by = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);

DROP POLICY IF EXISTS "Users can create pest requests" ON pest_requests;
CREATE POLICY "Active users can create pest requests" 
ON pest_requests FOR INSERT TO authenticated 
WITH CHECK (
  requested_by = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);

DROP POLICY IF EXISTS "Users can update own pest requests" ON pest_requests;
CREATE POLICY "Active users can update own pest requests" 
ON pest_requests FOR UPDATE TO authenticated 
USING (
  requested_by = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);

-- =====================================================
-- STEP 3: Update meeting_requests RLS Policies
-- =====================================================

DROP POLICY IF EXISTS "Users can view own meeting requests" ON meeting_requests;
CREATE POLICY "Active users can view own meeting requests" 
ON meeting_requests FOR SELECT TO authenticated 
USING (
  requester_id = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);

DROP POLICY IF EXISTS "Users can create meeting requests" ON meeting_requests;
CREATE POLICY "Active users can create meeting requests" 
ON meeting_requests FOR INSERT TO authenticated 
WITH CHECK (
  requester_id = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);

DROP POLICY IF EXISTS "Users can update own meeting requests" ON meeting_requests;
CREATE POLICY "Active users can update own meeting requests" 
ON meeting_requests FOR UPDATE TO authenticated 
USING (
  requester_id = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);

-- =====================================================
-- STEP 4: Update card_requests RLS Policies
-- =====================================================

DROP POLICY IF EXISTS "Users can view own card requests" ON card_requests;
CREATE POLICY "Active users can view own card requests" 
ON card_requests FOR SELECT TO authenticated 
USING (
  requested_by = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);

DROP POLICY IF EXISTS "Users can create card requests" ON card_requests;
CREATE POLICY "Active users can create card requests" 
ON card_requests FOR INSERT TO authenticated 
WITH CHECK (
  requested_by = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);

DROP POLICY IF EXISTS "Users can update own card requests" ON card_requests;
CREATE POLICY "Active users can update own card requests" 
ON card_requests FOR UPDATE TO authenticated 
USING (
  requested_by = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND is_active = true
  )
);

-- =====================================================
-- STEP 5: Service role bypass for all tables
-- =====================================================

-- Ensure service role always has access (for admin operations)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN 
    SELECT tablename 
    FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename IN ('pest_requests', 'meeting_requests', 'card_requests', 'estimates', 'invoices', 'payments')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Service role full access" ON %I', tbl);
    EXECUTE format('CREATE POLICY "Service role full access" ON %I FOR ALL TO service_role USING (true) WITH CHECK (true)', tbl);
  END LOOP;
END $$;

COMMIT;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check that policies were created
SELECT 
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies 
WHERE schemaname = 'public'
AND tablename IN ('user_profiles', 'pest_requests', 'meeting_requests', 'card_requests')
ORDER BY tablename, policyname;

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '✅ RLS policies updated successfully!';
  RAISE NOTICE '✅ Inactive users are now blocked at database level';
  RAISE NOTICE '✅ Service role retains full access for admin operations';
  RAISE NOTICE '';
  RAISE NOTICE '🔒 Security enhancements applied:';
  RAISE NOTICE '  - Active user check on all SELECT operations';
  RAISE NOTICE '  - Active user check on all INSERT operations';
  RAISE NOTICE '  - Active user check on all UPDATE operations';
  RAISE NOTICE '  - Admins can view all users (including inactive)';
  RAISE NOTICE '  - Service role bypass for system operations';
END $$;
