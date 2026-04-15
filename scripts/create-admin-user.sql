-- =====================================================
-- CREATE ADMIN USER MANUALLY
-- Run this script AFTER running 99-complete-setup.sql
-- =====================================================

-- Step 1: Get the role, department, and location IDs
DO $$
DECLARE
  admin_role_id INTEGER;
  admin_dept_id INTEGER;
  admin_location_id INTEGER;
  admin_user_id UUID;
BEGIN
  -- Get IDs from lookup tables
  SELECT id INTO admin_role_id FROM roles WHERE name = 'admin';
  SELECT id INTO admin_dept_id FROM departments WHERE name = 'Administration';
  SELECT id INTO admin_location_id FROM locations WHERE name = 'Head Office';

  -- Check if lookup data exists
  IF admin_role_id IS NULL OR admin_dept_id IS NULL OR admin_location_id IS NULL THEN
    RAISE EXCEPTION 'Required lookup data not found. Please run 99-complete-setup.sql first!';
  END IF;

  RAISE NOTICE 'Found lookup data - Role: %, Dept: %, Location: %', admin_role_id, admin_dept_id, admin_location_id;

  -- Generate a consistent UUID for this user (you can change this)
  -- Or use: SELECT gen_random_uuid() for a new one each time
  admin_user_id := '00000000-0000-0000-0000-000000000001'::UUID;

  -- Step 2: Create user profile (this will be linked to Supabase Auth later)
  INSERT INTO user_profiles (
    id,
    email,
    full_name,
    phone,
    role_id,
    department_id,
    location_id,
    user_type,
    is_active
  ) VALUES (
    admin_user_id,
    'ohemengappiah@qccgh.com',
    'Ohemeng Appiah',
    '+233-24-123-4567',
    admin_role_id,
    admin_dept_id,
    admin_location_id,
    'staff',
    true
  )
  ON CONFLICT (email) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    role_id = EXCLUDED.role_id,
    department_id = EXCLUDED.department_id,
    location_id = EXCLUDED.location_id,
    is_active = EXCLUDED.is_active;

  RAISE NOTICE '✓ User profile created/updated for: ohemengappiah@qccgh.com';
  RAISE NOTICE '✓ User ID: %', admin_user_id;
  RAISE NOTICE '';
  RAISE NOTICE '=== NEXT STEPS ===';
  RAISE NOTICE '1. Go to Supabase Dashboard → Authentication → Users';
  RAISE NOTICE '2. Click "Add User" → "Create new user"';
  RAISE NOTICE '3. Email: ohemengappiah@qccgh.com';
  RAISE NOTICE '4. Password: ghana';
  RAISE NOTICE '5. IMPORTANT: Copy the User ID from the created auth user';
  RAISE NOTICE '6. Run this command to link them:';
  RAISE NOTICE '   UPDATE user_profiles SET id = ''<PASTE-AUTH-USER-ID-HERE>'' WHERE email = ''ohemengappiah@qccgh.com'';';
  
END $$;

-- =====================================================
-- ALTERNATIVE: If you have the Supabase Auth User ID
-- =====================================================
-- If you already created the auth user in Supabase dashboard,
-- uncomment and run this to update the profile with the correct UUID:

-- UPDATE user_profiles 
-- SET id = 'PASTE-YOUR-AUTH-USER-UUID-HERE'::UUID
-- WHERE email = 'ohemengappiah@qccgh.com';
