-- =====================================================
-- ADD MARKETING HEAD OFFICE ROLE
-- Run this if you already have the database set up
-- =====================================================

-- Insert the new role
INSERT INTO roles (name, display_name, description) VALUES
  ('marketing-head-office', 'Marketing Head Office', 'Head office marketing staff')
ON CONFLICT (name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description;

-- Update the estimates policies to include the new role
DROP POLICY IF EXISTS "Marketing and admins can create estimates" ON estimates_table;
DROP POLICY IF EXISTS "Marketing and admins can update estimates" ON estimates_table;

CREATE POLICY "Marketing and admins can create estimates" ON estimates_table FOR INSERT TO authenticated 
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('marketing-regional', 'marketing-head', 'marketing-head-office', 'admin')));

CREATE POLICY "Marketing and admins can update estimates" ON estimates_table FOR UPDATE TO authenticated 
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('marketing-regional', 'marketing-head', 'marketing-head-office', 'admin')));

-- Show confirmation
DO $$
BEGIN
  RAISE NOTICE '✓ Marketing Head Office role added successfully!';
  RAISE NOTICE '✓ Estimates policies updated to include new role';
  RAISE NOTICE '';
  RAISE NOTICE 'Role details:';
  RAISE NOTICE '  - Name: marketing-head-office';
  RAISE NOTICE '  - Display: Marketing Head Office';
  RAISE NOTICE '  - Description: Head office marketing staff';
  RAISE NOTICE '';
  RAISE NOTICE 'Permissions:';
  RAISE NOTICE '  - Can create and update estimates';
  RAISE NOTICE '  - Can be assigned tasks by marketing-head';
  RAISE NOTICE '  - Works at Head Office location';
END $$;
