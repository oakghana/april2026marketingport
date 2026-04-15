-- ============================================================================
-- COMPREHENSIVE RLS POLICIES - Role-Based Access Control
-- ============================================================================
-- This script sets up complete RLS policies for all tables with proper
-- role-based access control. It ensures users can only access data they
-- are authorized to see based on their role.
-- ============================================================================

-- ============================================================================
-- HELPER FUNCTION: Get user's role name
-- ============================================================================
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT r.name
  FROM user_profiles up
  JOIN roles r ON r.id = up.role_id
  WHERE up.id = auth.uid()
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ============================================================================
-- HELPER FUNCTION: Check if user is admin
-- ============================================================================
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_profiles up
    JOIN roles r ON r.id = up.role_id
    WHERE up.id = auth.uid()
    AND r.name = 'admin'
  )
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ============================================================================
-- HELPER FUNCTION: Check if user is staff
-- ============================================================================
CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_profiles up
    JOIN roles r ON r.id = up.role_id
    WHERE up.id = auth.uid()
    AND r.name != 'non-staff'
  )
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ============================================================================
-- USER_PROFILES TABLE
-- ============================================================================
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_read_own_profile" ON user_profiles;
DROP POLICY IF EXISTS "users_update_own_profile" ON user_profiles;
DROP POLICY IF EXISTS "admins_read_all_profiles" ON user_profiles;
DROP POLICY IF EXISTS "service_role_all_access" ON user_profiles;

-- Users can read their own profile
CREATE POLICY "users_read_own_profile" 
ON user_profiles FOR SELECT 
TO authenticated 
USING (id = auth.uid());

-- Admins can read all profiles
CREATE POLICY "admins_read_all_profiles" 
ON user_profiles FOR SELECT 
TO authenticated 
USING (is_admin());

-- Users can update their own profile
CREATE POLICY "users_update_own_profile" 
ON user_profiles FOR UPDATE 
TO authenticated 
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Service role has full access (for API operations)
CREATE POLICY "service_role_all_access" 
ON user_profiles FOR ALL 
TO service_role 
USING (true)
WITH CHECK (true);

-- ============================================================================
-- PEST_REQUESTS TABLE
-- ============================================================================
ALTER TABLE pest_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_read_own_requests" ON pest_requests;
DROP POLICY IF EXISTS "staff_read_assigned_requests" ON pest_requests;
DROP POLICY IF EXISTS "admins_read_all_requests" ON pest_requests;
DROP POLICY IF EXISTS "users_create_requests" ON pest_requests;
DROP POLICY IF EXISTS "staff_update_requests" ON pest_requests;

-- Non-staff users can only see their own requests
CREATE POLICY "users_read_own_requests" 
ON pest_requests FOR SELECT 
TO authenticated 
USING (requested_by = auth.uid());

-- Staff can see requests assigned to them
CREATE POLICY "staff_read_assigned_requests" 
ON pest_requests FOR SELECT 
TO authenticated 
USING (
  is_staff() AND (
    assigned_to = auth.uid() OR
    is_admin()
  )
);

-- All authenticated users can create requests
CREATE POLICY "users_create_requests" 
ON pest_requests FOR INSERT 
TO authenticated 
WITH CHECK (requested_by = auth.uid());

-- Staff can update requests
CREATE POLICY "staff_update_requests" 
ON pest_requests FOR UPDATE 
TO authenticated 
USING (is_staff())
WITH CHECK (is_staff());

-- ============================================================================
-- MEETING_REQUESTS TABLE
-- ============================================================================
ALTER TABLE meeting_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_read_own_meetings" ON meeting_requests;
DROP POLICY IF EXISTS "staff_read_all_meetings" ON meeting_requests;
DROP POLICY IF EXISTS "staff_create_meetings" ON meeting_requests;
DROP POLICY IF EXISTS "staff_update_meetings" ON meeting_requests;

-- Users can only see their own meeting requests
CREATE POLICY "users_read_own_meetings" 
ON meeting_requests FOR SELECT 
TO authenticated 
USING (requested_by = auth.uid() OR is_staff());

-- Only staff can create meeting requests
CREATE POLICY "staff_create_meetings" 
ON meeting_requests FOR INSERT 
TO authenticated 
WITH CHECK (is_staff() AND requested_by = auth.uid());

-- Only staff can update meeting requests
CREATE POLICY "staff_update_meetings" 
ON meeting_requests FOR UPDATE 
TO authenticated 
USING (is_staff())
WITH CHECK (is_staff());

-- ============================================================================
-- CARD_REQUESTS TABLE
-- ============================================================================
ALTER TABLE card_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_read_own_cards" ON card_requests;
DROP POLICY IF EXISTS "staff_read_all_cards" ON card_requests;
DROP POLICY IF EXISTS "staff_create_cards" ON card_requests;
DROP POLICY IF EXISTS "staff_update_cards" ON card_requests;

-- Users can only see their own card requests
CREATE POLICY "users_read_own_cards" 
ON card_requests FOR SELECT 
TO authenticated 
USING (requested_by = auth.uid() OR is_staff());

-- Only staff can create card requests
CREATE POLICY "staff_create_cards" 
ON card_requests FOR INSERT 
TO authenticated 
WITH CHECK (is_staff() AND requested_by = auth.uid());

-- Only staff can update card requests
CREATE POLICY "staff_update_cards" 
ON card_requests FOR UPDATE 
TO authenticated 
USING (is_staff())
WITH CHECK (is_staff());

-- ============================================================================
-- INVOICES TABLE
-- ============================================================================
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_read_invoices" ON invoices;
DROP POLICY IF EXISTS "staff_manage_invoices" ON invoices;

-- Staff can read all invoices
CREATE POLICY "staff_read_invoices" 
ON invoices FOR SELECT 
TO authenticated 
USING (is_staff());

-- Staff can manage invoices
CREATE POLICY "staff_manage_invoices" 
ON invoices FOR ALL 
TO authenticated 
USING (is_staff())
WITH CHECK (is_staff());

-- ============================================================================
-- PAYMENTS TABLE
-- ============================================================================
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_read_payments" ON payments;
DROP POLICY IF EXISTS "staff_manage_payments" ON payments;

-- Staff can read all payments
CREATE POLICY "staff_read_payments" 
ON payments FOR SELECT 
TO authenticated 
USING (is_staff());

-- Staff can manage payments
CREATE POLICY "staff_manage_payments" 
ON payments FOR ALL 
TO authenticated 
USING (is_staff())
WITH CHECK (is_staff());

-- ============================================================================
-- ESTIMATES_TABLE
-- ============================================================================
ALTER TABLE estimates_table ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_read_estimates" ON estimates_table;
DROP POLICY IF EXISTS "staff_manage_estimates" ON estimates_table;

-- Staff can read all estimates
CREATE POLICY "staff_read_estimates" 
ON estimates_table FOR SELECT 
TO authenticated 
USING (is_staff());

-- Staff can manage estimates
CREATE POLICY "staff_manage_estimates" 
ON estimates_table FOR ALL 
TO authenticated 
USING (is_staff())
WITH CHECK (is_staff());

-- ============================================================================
-- LOOKUP TABLES (Already handled by script 21, but ensuring they exist)
-- ============================================================================

-- Ensure all authenticated users can read lookup tables
DO $$
DECLARE
    lookup_table TEXT;
BEGIN
    FOR lookup_table IN 
        SELECT unnest(ARRAY['roles', 'departments', 'locations', 'chemicals', 
                           'ranks', 'pest_service_types', 'clients'])
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', lookup_table);
        
        EXECUTE format('
            DROP POLICY IF EXISTS "authenticated_read_%I" ON %I;
            CREATE POLICY "authenticated_read_%I" 
            ON %I FOR SELECT 
            TO authenticated 
            USING (true);
        ', lookup_table, lookup_table, lookup_table, lookup_table);
    END LOOP;
END $$;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Show all policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- Test helper functions
SELECT 
    'Current User Role: ' || COALESCE(get_user_role(), 'Not authenticated') as user_info,
    'Is Admin: ' || COALESCE(is_admin()::text, 'false') as admin_check,
    'Is Staff: ' || COALESCE(is_staff()::text, 'false') as staff_check;
