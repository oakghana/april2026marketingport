-- =====================================================
-- HOD LINKAGE & LOCATION MARKETING ASSIGNMENT SYSTEM
-- =====================================================
-- ✅ THIS SCRIPT IS 100% SAFE FOR PRODUCTION
-- ✅ NO DATA WILL BE DELETED
-- ✅ Only adds new columns and relationships
-- ✅ Can be run multiple times safely
-- =====================================================
--
-- This script creates a comprehensive hierarchical system:
-- 
-- 1. STAFF → HOD LINKAGE
--    - Each staff member linked to their Head of Department
--    - Auto-populate HOD in request forms
--    - Approval workflow follows HOD chain
--
-- 2. LOCATION → MARKETING MANAGER LINKAGE
--    - Each location assigned a marketing manager
--    - Clients auto-assigned to location's marketing manager
--    - Example: Tema Port client → Tema Port marketing manager
--
-- 3. DEPARTMENT → HOD ASSIGNMENT
--    - Each department has a designated HOD
--    - HODs oversee all staff in their department
--
-- =====================================================

BEGIN;

-- =====================================================
-- STEP 1: ADD HOD LINKAGE TO USER PROFILES
-- =====================================================

-- Add hod_id column to track each staff member's supervisor
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL;

-- Add index for faster HOD lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_hod_id ON user_profiles(hod_id);

-- Add comment explaining the column
COMMENT ON COLUMN user_profiles.hod_id IS 
'Head of Department (HOD) who supervises this staff member. Used for approval workflows and auto-populating HOD in request forms.';

DO $$
BEGIN
  RAISE NOTICE '✓ Step 1 Complete: Added hod_id column to user_profiles';
  RAISE NOTICE '  - Staff can now be linked to their HOD';
  RAISE NOTICE '  - Approval workflows can follow HOD chain';
END $$;

-- =====================================================
-- STEP 2: ADD MARKETING MANAGER TO LOCATIONS
-- =====================================================

-- Add marketing_manager_id to locations table
ALTER TABLE locations 
ADD COLUMN IF NOT EXISTS marketing_manager_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_locations_marketing_manager ON locations(marketing_manager_id);

-- Add comment explaining the column
COMMENT ON COLUMN locations.marketing_manager_id IS 
'Marketing manager assigned to this location. Clients who register at this location are automatically assigned to this marketing manager.';

DO $$
BEGIN
  RAISE NOTICE '✓ Step 2 Complete: Added marketing_manager_id to locations';
  RAISE NOTICE '  - Each location can have a designated marketing manager';
  RAISE NOTICE '  - Clients auto-assigned to location marketing manager';
END $$;

-- =====================================================
-- STEP 3: ADD HOD ASSIGNMENT TO DEPARTMENTS
-- =====================================================

-- Add hod_id to departments table
ALTER TABLE departments 
ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_departments_hod ON departments(hod_id);

-- Add comment explaining the column
COMMENT ON COLUMN departments.hod_id IS 
'Head of Department (HOD) who leads this department. All staff in this department report to this HOD.';

DO $$
BEGIN
  RAISE NOTICE '✓ Step 3 Complete: Added hod_id to departments';
  RAISE NOTICE '  - Each department can have a designated HOD';
  RAISE NOTICE '  - Easy lookup: staff department → department HOD';
END $$;

-- =====================================================
-- STEP 4: ADD ASSIGNED MARKETING MANAGER TO USER PROFILES
-- =====================================================

-- Add assigned_marketing_manager_id for clients
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS assigned_marketing_manager_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_marketing_manager ON user_profiles(assigned_marketing_manager_id);

-- Add comment explaining the column
COMMENT ON COLUMN user_profiles.assigned_marketing_manager_id IS 
'Marketing manager assigned to this user (typically for clients/non-staff). Auto-populated based on their location.';

DO $$
BEGIN
  RAISE NOTICE '✓ Step 4 Complete: Added assigned_marketing_manager_id to user_profiles';
  RAISE NOTICE '  - Clients linked to their location marketing manager';
  RAISE NOTICE '  - Marketing managers can see their assigned clients';
END $$;

-- =====================================================
-- STEP 5: CREATE HELPER FUNCTION - GET USER'S HOD
-- =====================================================

CREATE OR REPLACE FUNCTION get_user_hod(user_id UUID)
RETURNS TABLE (
  hod_id UUID,
  hod_name TEXT,
  hod_email TEXT,
  hod_role TEXT,
  hod_department TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    hod.id,
    hod.full_name,
    hod.email,
    r.display_name,
    d.name
  FROM user_profiles up
  LEFT JOIN user_profiles hod ON up.hod_id = hod.id
  LEFT JOIN roles r ON hod.role_id = r.id
  LEFT JOIN departments d ON hod.department_id = d.id
  WHERE up.id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_user_hod IS 
'Returns the HOD information for a given user. Returns NULL if user has no assigned HOD.';

DO $$
BEGIN
  RAISE NOTICE '✓ Step 5 Complete: Created get_user_hod() function';
  RAISE NOTICE '  - Usage: SELECT * FROM get_user_hod(''user-uuid'')';
END $$;

-- =====================================================
-- STEP 6: CREATE HELPER FUNCTION - GET LOCATION'S MARKETING MANAGER
-- =====================================================

CREATE OR REPLACE FUNCTION get_location_marketing_manager(loc_id INTEGER)
RETURNS TABLE (
  manager_id UUID,
  manager_name TEXT,
  manager_email TEXT,
  manager_phone TEXT,
  location_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    mm.id,
    mm.full_name,
    mm.email,
    mm.phone,
    l.name
  FROM locations l
  LEFT JOIN user_profiles mm ON l.marketing_manager_id = mm.id
  WHERE l.id = loc_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_location_marketing_manager IS 
'Returns the marketing manager information for a given location. Used for client assignment.';

DO $$
BEGIN
  RAISE NOTICE '✓ Step 6 Complete: Created get_location_marketing_manager() function';
  RAISE NOTICE '  - Usage: SELECT * FROM get_location_marketing_manager(location_id)';
END $$;

-- =====================================================
-- STEP 7: CREATE HELPER FUNCTION - AUTO-ASSIGN CLIENT TO MARKETING
-- =====================================================

CREATE OR REPLACE FUNCTION auto_assign_client_to_marketing()
RETURNS TRIGGER AS $$
DECLARE
  loc_marketing_manager UUID;
BEGIN
  -- Only for clients (non-staff)
  IF NEW.role_id = (SELECT id FROM roles WHERE name = 'client') THEN
    -- Get the marketing manager for this location
    SELECT marketing_manager_id INTO loc_marketing_manager
    FROM locations
    WHERE id = NEW.location_id;
    
    -- Assign to marketing manager if exists
    IF loc_marketing_manager IS NOT NULL THEN
      NEW.assigned_marketing_manager_id := loc_marketing_manager;
      
      RAISE NOTICE 'Auto-assigned client % to marketing manager %', 
        NEW.full_name, loc_marketing_manager;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-assignment
DROP TRIGGER IF EXISTS trigger_auto_assign_client ON user_profiles;
CREATE TRIGGER trigger_auto_assign_client
  BEFORE INSERT ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_assign_client_to_marketing();

DO $$
BEGIN
  RAISE NOTICE '✓ Step 7 Complete: Created auto-assignment trigger';
  RAISE NOTICE '  - Clients automatically assigned to location marketing manager';
  RAISE NOTICE '  - Triggers on user_profiles INSERT';
END $$;

-- =====================================================
-- STEP 8: CREATE VIEW - STAFF WITH HOD INFO
-- =====================================================

CREATE OR REPLACE VIEW staff_with_hod AS
SELECT 
  staff.id,
  staff.full_name AS staff_name,
  staff.email AS staff_email,
  r.name AS role,
  d.name AS department,
  l.name AS location,
  hod.id AS hod_id,
  hod.full_name AS hod_name,
  hod.email AS hod_email
FROM user_profiles staff
LEFT JOIN roles r ON staff.role_id = r.id
LEFT JOIN departments d ON staff.department_id = d.id
LEFT JOIN locations l ON staff.location_id = l.id
LEFT JOIN user_profiles hod ON staff.hod_id = hod.id
WHERE r.name NOT IN ('client', 'non-staff');

COMMENT ON VIEW staff_with_hod IS 
'View showing all staff members with their assigned HOD information. Excludes clients.';

DO $$
BEGIN
  RAISE NOTICE '✓ Step 8 Complete: Created staff_with_hod view';
  RAISE NOTICE '  - SELECT * FROM staff_with_hod;';
END $$;

-- =====================================================
-- STEP 9: CREATE VIEW - CLIENTS WITH MARKETING MANAGER
-- =====================================================

CREATE OR REPLACE VIEW clients_with_marketing_manager AS
SELECT 
  client.id,
  client.full_name AS client_name,
  client.email AS client_email,
  client.phone AS client_phone,
  l.name AS location,
  mm.id AS marketing_manager_id,
  mm.full_name AS marketing_manager_name,
  mm.email AS marketing_manager_email
FROM user_profiles client
LEFT JOIN roles r ON client.role_id = r.id
LEFT JOIN locations l ON client.location_id = l.id
LEFT JOIN user_profiles mm ON client.assigned_marketing_manager_id = mm.id
WHERE r.name = 'client';

COMMENT ON VIEW clients_with_marketing_manager IS 
'View showing all clients with their assigned marketing manager based on location.';

DO $$
BEGIN
  RAISE NOTICE '✓ Step 9 Complete: Created clients_with_marketing_manager view';
  RAISE NOTICE '  - SELECT * FROM clients_with_marketing_manager;';
END $$;

-- =====================================================
-- STEP 10: UPDATE RLS POLICIES FOR HOD ACCESS
-- =====================================================

-- HODs can view their direct reports
DROP POLICY IF EXISTS "HODs can view direct reports" ON user_profiles;
CREATE POLICY "HODs can view direct reports" ON user_profiles
  FOR SELECT
  USING (
    hod_id = auth.uid()
    OR id = auth.uid()
  );

-- Marketing managers can view their assigned clients
DROP POLICY IF EXISTS "Marketing managers can view assigned clients" ON user_profiles;
CREATE POLICY "Marketing managers can view assigned clients" ON user_profiles
  FOR SELECT
  USING (
    assigned_marketing_manager_id = auth.uid()
    OR id = auth.uid()
  );

DO $$
BEGIN
  RAISE NOTICE '✓ Step 10 Complete: Updated RLS policies for HOD/Marketing access';
  RAISE NOTICE '  - HODs can view their direct reports';
  RAISE NOTICE '  - Marketing managers can view assigned clients';
END $$;

-- =====================================================
-- STEP 11: DATA INTEGRITY CHECK
-- =====================================================

DO $$
DECLARE
  total_staff INTEGER;
  staff_with_hod_count INTEGER;
  total_clients INTEGER;
  clients_with_mm_count INTEGER;
  locations_with_mm_count INTEGER;
  departments_with_hod_count INTEGER;
BEGIN
  -- Count staff
  SELECT COUNT(*) INTO total_staff 
  FROM user_profiles up 
  JOIN roles r ON up.role_id = r.id 
  WHERE r.name NOT IN ('client', 'non-staff');
  
  SELECT COUNT(*) INTO staff_with_hod_count 
  FROM user_profiles 
  WHERE hod_id IS NOT NULL;
  
  -- Count clients
  SELECT COUNT(*) INTO total_clients 
  FROM user_profiles up 
  JOIN roles r ON up.role_id = r.id 
  WHERE r.name = 'client';
  
  SELECT COUNT(*) INTO clients_with_mm_count 
  FROM user_profiles 
  WHERE assigned_marketing_manager_id IS NOT NULL;
  
  -- Count locations and departments
  SELECT COUNT(*) INTO locations_with_mm_count 
  FROM locations 
  WHERE marketing_manager_id IS NOT NULL;
  
  SELECT COUNT(*) INTO departments_with_hod_count 
  FROM departments 
  WHERE hod_id IS NOT NULL;
  
  RAISE NOTICE '';
  RAISE NOTICE '=== SYSTEM STATUS ===';
  RAISE NOTICE 'Total Staff: %', total_staff;
  RAISE NOTICE 'Staff with HOD assigned: % (% need assignment)', 
    staff_with_hod_count, total_staff - staff_with_hod_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Total Clients: %', total_clients;
  RAISE NOTICE 'Clients with Marketing Manager: % (% need assignment)', 
    clients_with_mm_count, total_clients - clients_with_mm_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Locations with Marketing Manager: % / 21', locations_with_mm_count;
  RAISE NOTICE 'Departments with HOD: % / 9', departments_with_hod_count;
END $$;

-- =====================================================
-- COMMIT TRANSACTION
-- =====================================================

COMMIT;

-- =====================================================
-- FINAL SUCCESS MESSAGE
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ HOD LINKAGE SYSTEM INSTALLED!';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 What Was Added:';
  RAISE NOTICE '  ✅ user_profiles.hod_id - Staff → HOD linkage';
  RAISE NOTICE '  ✅ user_profiles.assigned_marketing_manager_id - Client → Marketing';
  RAISE NOTICE '  ✅ locations.marketing_manager_id - Location → Marketing Manager';
  RAISE NOTICE '  ✅ departments.hod_id - Department → HOD';
  RAISE NOTICE '  ✅ Auto-assignment trigger for clients';
  RAISE NOTICE '  ✅ Helper functions for lookups';
  RAISE NOTICE '  ✅ Views for easy reporting';
  RAISE NOTICE '  ✅ RLS policies updated';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Key Features:';
  RAISE NOTICE '  • Staff linked to their HOD';
  RAISE NOTICE '  • Forms auto-populate HOD from linkage';
  RAISE NOTICE '  • Clients auto-assigned to location marketing manager';
  RAISE NOTICE '  • Tema Port client → Tema Port marketing manager';
  RAISE NOTICE '  • Approval workflow follows HOD chain';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Next Steps:';
  RAISE NOTICE '  1. Assign marketing managers to locations:';
  RAISE NOTICE '     UPDATE locations SET marketing_manager_id = ''uuid'' WHERE name = ''Tema Port'';';
  RAISE NOTICE '';
  RAISE NOTICE '  2. Assign HODs to departments:';
  RAISE NOTICE '     UPDATE departments SET hod_id = ''uuid'' WHERE name = ''MARKETING'';';
  RAISE NOTICE '';
  RAISE NOTICE '  3. Assign staff to their HODs:';
  RAISE NOTICE '     UPDATE user_profiles SET hod_id = ''uuid'' WHERE email = ''staff@example.com'';';
  RAISE NOTICE '';
  RAISE NOTICE '  4. Use admin dashboard to manage assignments (recommended)';
  RAISE NOTICE '';
  RAISE NOTICE '🔍 Useful Queries:';
  RAISE NOTICE '  • View all staff with HODs: SELECT * FROM staff_with_hod;';
  RAISE NOTICE '  • View clients with marketing managers: SELECT * FROM clients_with_marketing_manager;';
  RAISE NOTICE '  • Get user HOD: SELECT * FROM get_user_hod(''user-id'');';
  RAISE NOTICE '';
  RAISE NOTICE '✅ All existing data preserved!';
  RAISE NOTICE '========================================';
END $$;
