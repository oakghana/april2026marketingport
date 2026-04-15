-- =====================================================
-- Fix Missing User Profiles
-- This script creates user profiles for any auth users that don't have them
-- =====================================================

-- First, let's see if there are any auth users without profiles
-- Run this to identify orphaned auth users:
-- SELECT au.id, au.email, au.created_at
-- FROM auth.users au
-- LEFT JOIN user_profiles up ON au.id = up.id
-- WHERE up.id IS NULL;

-- Create a function to auto-create profiles for existing auth users
CREATE OR REPLACE FUNCTION create_profile_for_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  default_role_id INTEGER;
  default_dept_id INTEGER;
  default_location_id INTEGER;
BEGIN
  -- Get default role (staff)
  SELECT id INTO default_role_id FROM roles WHERE name = 'staff' LIMIT 1;
  
  -- Get default department (Administration or first available)
  SELECT id INTO default_dept_id FROM departments ORDER BY name LIMIT 1;
  
  -- Get default location (Head Office or first available)
  SELECT id INTO default_location_id FROM locations ORDER BY name LIMIT 1;
  
  -- Insert profile if it doesn't exist
  INSERT INTO user_profiles (
    id,
    email,
    full_name,
    role_id,
    department_id,
    location_id,
    user_type,
    is_active
  ) VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)), -- Extract name from email if not provided
    COALESCE((NEW.raw_user_meta_data->>'role_id')::INTEGER, default_role_id),
    COALESCE((NEW.raw_user_meta_data->>'department_id')::INTEGER, default_dept_id),
    COALESCE((NEW.raw_user_meta_data->>'location_id')::INTEGER, default_location_id),
    'staff',
    false -- Require admin activation
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create profiles for new auth users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_profile_for_auth_user();

-- Now backfill profiles for any existing auth users without profiles
INSERT INTO user_profiles (
  id,
  email,
  full_name,
  role_id,
  department_id,
  location_id,
  user_type,
  is_active
)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1)),
  (SELECT id FROM roles WHERE name = 'staff' LIMIT 1),
  (SELECT id FROM departments ORDER BY name LIMIT 1),
  (SELECT id FROM locations ORDER BY name LIMIT 1),
  'staff',
  false
FROM auth.users au
LEFT JOIN user_profiles up ON au.id = up.id
WHERE up.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Display results
DO $$
DECLARE
  profile_count INTEGER;
  auth_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO profile_count FROM user_profiles;
  SELECT COUNT(*) INTO auth_count FROM auth.users;
  
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Profile Sync Complete';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Auth users: %', auth_count;
  RAISE NOTICE 'User profiles: %', profile_count;
  RAISE NOTICE '';
  
  IF auth_count = profile_count THEN
    RAISE NOTICE '✓ All auth users have profiles';
  ELSE
    RAISE NOTICE '⚠ Warning: % auth users without profiles', (auth_count - profile_count);
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE 'Note: New profiles are created with is_active=false';
  RAISE NOTICE 'Admin must activate them in the user management page.';
  RAISE NOTICE '========================================';
END $$;

-- List any users that need activation
SELECT 
  up.id,
  up.email,
  up.full_name,
  r.name as role,
  up.is_active,
  up.created_at
FROM user_profiles up
LEFT JOIN roles r ON up.role_id = r.id
WHERE up.is_active = false
ORDER BY up.created_at DESC;
