-- =====================================================
-- QCC Marketing App - Add Admin User
-- Script 26: Create ohemengappiah@qccgh.com with admin role
-- =====================================================

-- STEP 1: Create Supabase Auth User
-- This must be done through Supabase Dashboard or API first:
-- 1. Go to Supabase Dashboard > Authentication > Users
-- 2. Click "Add User"
-- 3. Email: ohemengappiah@qccgh.com
-- 4. Password: ghana
-- 5. Copy the generated user ID

-- STEP 2: Insert user profile with the Auth user ID
-- Replace 'AUTH_USER_ID_HERE' with the actual UUID from Supabase Auth

INSERT INTO user_profiles (
  id,  -- This MUST match the Supabase Auth user ID
  email,
  full_name,
  phone,
  role_id,
  department_id,
  location_id,
  user_type,
  is_active
) VALUES (
  '8b4f0d28-d3a5-404c-a0a1-feaef3d60b87',  -- Replace with actual Auth user ID
  'ohemengappiah@qccgh.com',
  'Ohemeng Appiah',
  '+233-24-123-4567',
  (SELECT id FROM roles WHERE name = 'admin' LIMIT 1),
  (SELECT id FROM departments WHERE name = 'Administration' LIMIT 1),
  (SELECT id FROM locations WHERE name = 'Head Office - Accra' LIMIT 1),
  'staff',
  true
)
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role_id = EXCLUDED.role_id,
  department_id = EXCLUDED.department_id,
  location_id = EXCLUDED.location_id,
  is_active = true,
  updated_at = NOW();

-- Verify the user was created
SELECT 
  up.id,
  up.email,
  up.full_name,
  r.name as role,
  d.name as department,
  l.name as location,
  up.is_active
FROM user_profiles up
LEFT JOIN roles r ON up.role_id = r.id
LEFT JOIN departments d ON up.department_id = d.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE up.email = 'ohemengappiah@qccgh.com';

-- Display success message
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'User profile created successfully!';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'User: ohemengappiah@qccgh.com';
  RAISE NOTICE 'Role: Admin';
  RAISE NOTICE 'Password: ghana';
  RAISE NOTICE '';
  RAISE NOTICE 'You can now log in with these credentials.';
  RAISE NOTICE '========================================';
END $$;
