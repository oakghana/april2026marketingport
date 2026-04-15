-- =====================================================
-- QCC Marketing App - Create Test Users
-- Script 07: Create test user profiles
-- Note: Auth users must be created separately in Supabase Dashboard
-- =====================================================

-- Insert test user profiles
-- These profiles will link to Supabase Auth users

-- 1. Administrator User
INSERT INTO users (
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
  gen_random_uuid(),
  'ohemengappiah@qccgh.com',
  'Ohemeng Appiah',
  '+233-24-123-4567',
  (SELECT id FROM roles WHERE name = 'admin' LIMIT 1),
  (SELECT id FROM departments WHERE name = 'Administration' LIMIT 1),
  (SELECT id FROM locations WHERE name = 'Head Office - Accra' LIMIT 1),
  'staff',
  true
)
ON CONFLICT (email) DO UPDATE SET
  is_active = true,
  role_id = (SELECT id FROM roles WHERE name = 'admin' LIMIT 1);

-- 2. Test User (Marketing Regional)
INSERT INTO users (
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
  gen_random_uuid(),
  'yp@gmail.com',
  'Test User',
  '+233-24-987-6543',
  (SELECT id FROM roles WHERE name = 'marketing-regional' LIMIT 1),
  (SELECT id FROM departments WHERE name = 'Marketing' LIMIT 1),
  (SELECT id FROM locations WHERE name = 'Kumasi Regional Office' LIMIT 1),
  'staff',
  true
)
ON CONFLICT (email) DO UPDATE SET
  is_active = true;

-- Display instructions
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Test user profiles created successfully!';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'IMPORTANT: You must create Supabase Auth users manually:';
  RAISE NOTICE '';
  RAISE NOTICE '1. Go to Supabase Dashboard > Authentication > Users';
  RAISE NOTICE '2. Click "Add User" and create:';
  RAISE NOTICE '   - Email: ohemengappiah@qccgh.com';
  RAISE NOTICE '   - Password: ghana';
  RAISE NOTICE '';
  RAISE NOTICE '3. Click "Add User" again and create:';
  RAISE NOTICE '   - Email: yp@gmail.com';
  RAISE NOTICE '   - Password: password';
  RAISE NOTICE '';
  RAISE NOTICE '4. After creating auth users, update their IDs in the users table';
  RAISE NOTICE '   to match the auth user IDs from Supabase';
  RAISE NOTICE '========================================';
END $$;
