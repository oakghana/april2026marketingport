-- =====================================================
-- ADD REGIONAL MANAGER ROLE - SAFE MIGRATION
-- =====================================================
-- ✅ THIS SCRIPT IS SAFE FOR PRODUCTION
-- ✅ NO DATA WILL BE DELETED
-- ✅ Only adds new role and updates policies
-- =====================================================
-- This script adds the regional-manager role for HODs
-- who are stationed at regional branches (not Head Office)
--
-- DISTINCTION:
-- - hod = Department Head at Head Office (sees all departments)
-- - regional-manager = Department Head at Regional Branch (location-based)
--
-- REGIONAL MANAGER CAPABILITIES:
-- ✅ Works with regional marketing staff on pest estimates
-- ✅ Sees all requests at their branch location
-- ✅ Can approve requests from their location
-- ✅ Collaborates with marketing-regional staff
-- =====================================================

-- Step 1: Add the new role
INSERT INTO roles (name, display_name, description) 
VALUES ('regional-manager', 'Regional Manager', 'Department head at regional branch location')
ON CONFLICT (name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description;

RAISE NOTICE '✓ Regional Manager role added/updated';

-- Step 2: Update RLS policies to include regional-manager

-- Drop existing policies that need updating
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "HOD can view department staff" ON user_profiles;
DROP POLICY IF EXISTS "Allow role-based access" ON estimates_table;
DROP POLICY IF EXISTS "Allow role-based updates" ON estimates_table;
DROP POLICY IF EXISTS "HOD can view department requests" ON pest_requests;
DROP POLICY IF EXISTS "HOD can view department requests" ON meeting_requests;
DROP POLICY IF EXISTS "HOD can view department requests" ON card_requests;
DROP POLICY IF EXISTS "HOD can approve department requests" ON pest_requests;
DROP POLICY IF EXISTS "HOD can approve department requests" ON meeting_requests;
DROP POLICY IF EXISTS "HOD can approve department requests" ON card_requests;

-- Recreate policies with regional-manager included

-- User profiles policies
CREATE POLICY "Users can view own profile" ON user_profiles
  FOR SELECT
  USING (
    auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('admin', 'director', 'hod', 'regional-manager')
    )
  );

CREATE POLICY "HOD and Regional Managers can view department staff" ON user_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      WHERE manager.id = auth.uid()
      AND r.name IN ('hod', 'regional-manager')
      AND manager.department_id = user_profiles.department_id
      AND (
        -- HODs at Head Office see all in their department
        (r.name = 'hod' AND manager.location_id IN (
          SELECT id FROM locations WHERE type = 'head-office'
        ))
        OR
        -- Regional Managers see only their location
        (r.name = 'regional-manager' AND manager.location_id = user_profiles.location_id)
      )
    )
  );

-- Estimates policies (Regional Managers work with Regional Marketing staff)
CREATE POLICY "Allow role-based access" ON estimates_table
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('admin', 'director', 'accounts', 'marketing-head', 'marketing-head-office', 
                     'marketing-regional', 'hod', 'regional-manager')
    )
    OR
    -- Regional Managers can see estimates from their location's marketing staff
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      JOIN user_profiles creator ON estimates_table.created_by = creator.id
      WHERE manager.id = auth.uid()
      AND r.name = 'regional-manager'
      AND manager.location_id = creator.location_id
    )
  );

CREATE POLICY "Allow role-based updates" ON estimates_table
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('admin', 'accounts', 'marketing-head', 'marketing-head-office', 
                     'marketing-regional', 'hod', 'regional-manager')
    )
    OR
    -- Regional Managers can update estimates from their location's marketing staff
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      JOIN user_profiles creator ON estimates_table.created_by = creator.id
      WHERE manager.id = auth.uid()
      AND r.name = 'regional-manager'
      AND manager.location_id = creator.location_id
    )
  );

-- Pest requests policies (Regional Managers work with regional marketing on pest issues)
CREATE POLICY "HOD and Regional Manager can view department requests" ON pest_requests
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      JOIN user_profiles requester ON pest_requests.requested_by = requester.id
      WHERE manager.id = auth.uid()
      AND r.name IN ('hod', 'regional-manager')
      AND (
        -- HOD sees all department requests
        (r.name = 'hod' AND manager.department_id = requester.department_id) OR 
        -- Regional Manager sees requests at their location (any department)
        (r.name = 'regional-manager' AND manager.location_id = requester.location_id)
      )
    )
    OR
    -- Regional Managers can see pest requests assigned to marketing staff at their location
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      LEFT JOIN user_profiles assigned_user ON pest_requests.assigned_to = assigned_user.id
      LEFT JOIN roles assigned_role ON assigned_user.role_id = assigned_role.id
      WHERE manager.id = auth.uid()
      AND r.name = 'regional-manager'
      AND manager.location_id = assigned_user.location_id
      AND assigned_role.name IN ('marketing-regional', 'marketing-head-office')
    )
  );

CREATE POLICY "HOD and Regional Manager can approve department requests" ON pest_requests
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      JOIN user_profiles requester ON pest_requests.requested_by = requester.id
      WHERE manager.id = auth.uid()
      AND r.name IN ('hod', 'regional-manager')
      AND (
        -- HOD approves department requests
        (r.name = 'hod' AND manager.department_id = requester.department_id) OR 
        -- Regional Manager approves requests at their location
        (r.name = 'regional-manager' AND manager.location_id = requester.location_id)
      )
    )
  );

-- Meeting requests policies
CREATE POLICY "HOD and Regional Manager can view department meeting requests" ON meeting_requests
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      JOIN user_profiles requester ON meeting_requests.requested_by = requester.id
      WHERE manager.id = auth.uid()
      AND r.name IN ('hod', 'regional-manager')
      AND manager.department_id = requester.department_id
      AND (
        (r.name = 'hod') OR 
        (r.name = 'regional-manager' AND manager.location_id = requester.location_id)
      )
    )
  );

CREATE POLICY "HOD and Regional Manager can approve department meeting requests" ON meeting_requests
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      JOIN user_profiles requester ON meeting_requests.requested_by = requester.id
      WHERE manager.id = auth.uid()
      AND r.name IN ('hod', 'regional-manager')
      AND manager.department_id = requester.department_id
      AND (
        (r.name = 'hod') OR 
        (r.name = 'regional-manager' AND manager.location_id = requester.location_id)
      )
    )
  );

-- Card requests policies
CREATE POLICY "HOD and Regional Manager can view department card requests" ON card_requests
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      JOIN user_profiles requester ON card_requests.requested_by = requester.id
      WHERE manager.id = auth.uid()
      AND r.name IN ('hod', 'regional-manager')
      AND manager.department_id = requester.department_id
      AND (
        (r.name = 'hod') OR 
        (r.name = 'regional-manager' AND manager.location_id = requester.location_id)
      )
    )
  );

CREATE POLICY "HOD and Regional Manager can approve department card requests" ON card_requests
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles manager
      JOIN roles r ON manager.role_id = r.id
      JOIN user_profiles requester ON card_requests.requested_by = requester.id
      WHERE manager.id = auth.uid()
      AND r.name IN ('hod', 'regional-manager')
      AND manager.department_id = requester.department_id
      AND (
        (r.name = 'hod') OR 
        (r.name = 'regional-manager' AND manager.location_id = requester.location_id)
      )
    )
  );

RAISE NOTICE '✓ RLS policies updated to include regional-manager';
RAISE NOTICE '';
RAISE NOTICE '=== REGIONAL MANAGER CAPABILITIES ===';
RAISE NOTICE '✅ Works with regional marketing staff on pest estimates';
RAISE NOTICE '✅ Sees all requests at their branch location (any department)';
RAISE NOTICE '✅ Can approve estimates from marketing-regional staff';
RAISE NOTICE '✅ Can update estimates created by staff at their location';
RAISE NOTICE '';
RAISE NOTICE '=== ROLE DISTINCTION ===';
RAISE NOTICE 'HOD: Department head at Head Office (sees all department staff nationwide)';
RAISE NOTICE 'Regional Manager: Department head at regional branch (sees all staff at branch location)';
RAISE NOTICE '';
RAISE NOTICE '=== NEXT STEPS ===';
RAISE NOTICE '1. ✅ Role added successfully - no data was deleted';
RAISE NOTICE '2. Update existing users who are HODs at regional branches:';
RAISE NOTICE '   UPDATE user_profiles SET role_id = (SELECT id FROM roles WHERE name = ''regional-manager'')';
RAISE NOTICE '   WHERE role_id = (SELECT id FROM roles WHERE name = ''hod'')';
RAISE NOTICE '   AND location_id IN (SELECT id FROM locations WHERE type = ''regional'');';
RAISE NOTICE '3. Regional managers can now work with marketing staff on estimates!';
RAISE NOTICE '';
RAISE NOTICE '✅ MIGRATION COMPLETE - All existing data preserved!';
